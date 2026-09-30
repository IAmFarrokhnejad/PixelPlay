package controllers

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/ZaguanLabs/groq-go/groq"
	"github.com/ZaguanLabs/groq-go/groq/option"
	"github.com/ZaguanLabs/groq-go/groq/types"
	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/database"
	"github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/models"
	"github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/utils"
	"github.com/joho/godotenv"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

var movieCollection *mongo.Collection = database.OpenCollection("movies")
var rankingCollection *mongo.Collection = database.OpenCollection("rankings")

var validate = validator.New()

func GetMovies() gin.HandlerFunc {

	return func(c *gin.Context) {
		ctx, cancel := context.WithTimeout(context.Background(), 100*time.Second) //regardless of what happens in function, query will timeout and clear any remaining resource
		defer cancel()
		movies := []models.Movie{}
		cursor, err := movieCollection.Find(ctx, bson.M{})

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"Error: ": "Failed to fetch movies!"})
			return
		}
		defer cursor.Close(ctx)

		if err = cursor.All(ctx, &movies); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"Error: ": "Failed to decode movies!"})
			return

		}

		c.JSON(http.StatusOK, movies)
	}
}

func GetMovie() gin.HandlerFunc {
	return func(c *gin.Context) {
		ctx, cancel := context.WithTimeout(context.Background(), 100*time.Second) //  Creates a context that automatically cancels after timeout
		defer cancel()                                                            // delays the execution of cancel until that function(cancel()) returns => context gets cleaned up and resources are freed even if an error causes the function to exit early.

		//Read a param from URL
		movieID := c.Param("imdb_id")
		if movieID == "" {
			c.JSON(http.StatusBadRequest, gin.H{"Error": "Movie ID is required..."})
			return
		}

		var movie models.Movie
		err := movieCollection.FindOne(ctx, bson.M{"imdb_id": movieID}).Decode(&movie)

		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"Error": "Movie not found!"})
			return
		}

		c.JSON(http.StatusOK, movie)
	}
}

func AddMovie() gin.HandlerFunc {
	return func(c *gin.Context) {
		ctx, cancel := context.WithTimeout(context.Background(), 100*time.Second)
		defer cancel()

		var movie models.Movie
		if err := c.ShouldBindJSON(&movie); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"Error": "Invalid input!"})
			return
		}

		if err := validate.Struct(movie); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"Error": "Validation failed!", "Details": err.Error()})
			return
		}

		result, err := movieCollection.InsertOne(ctx, movie)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"Error": "Failed to add movie..."})
			return
		}

		c.JSON(http.StatusCreated, result)
	}
}

func AdminReviewUpdate() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, err := utils.GetRoleFromContext(c)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"Error: ": "Role not found in the context!"})
			return
		}
		if role != "ADMIN" {
			c.JSON(http.StatusBadRequest, gin.H{"Error: ": "Invalid user role!"})
			return
		}

		movieId := c.Param("imdb_id")
		if movieId == "" {
			c.JSON(http.StatusBadRequest, gin.H{"Error: ": "Movie ID required!"})
			return
		}
		var req struct {
			AdminReview string `json:"admin_review"`
		}
		var resp struct {
			RankingName string `json:"ranking_name"`
			AdminReview string `json:"admin_review"`
		}

		if err := c.ShouldBind(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"Error: ": "Invalid request body!"})
			return
		}
		sentiment, rankVal, err := GetReviewRanking(req.AdminReview)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Error fetching review ranking!"})
			return
		}

		filter := bson.M{"imdb_id": movieId}
		update := bson.M{
			"$set": bson.M{
				"admin_review": req.AdminReview,
				"ranking": bson.M{
					"ranking_value": rankVal,
					"ranking_name":  sentiment,
				},
			},
		}

		var ctx, cancel = context.WithTimeout(context.Background(), 100*time.Second)
		defer cancel()

		result, err := movieCollection.UpdateOne(ctx, filter, update)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"Error: ": "Error updating the movie!"})
			return
		}

		if result.MatchedCount == 0 {
			c.JSON(http.StatusNotFound, gin.H{"Error: ": "Movie not found!"})
			return
		}
		resp.RankingName = sentiment
		resp.AdminReview = req.AdminReview

		c.JSON(http.StatusOK, resp)
	}
}

func GetReviewRanking(admin string) (string, int, error) {
	rankings, err := GetRankings()
	if err != nil {
		return "", 0, err
	}
	sentimentDelimited := ""

	for _, ranking := range rankings {
		if ranking.RankingValue != 999 {
			sentimentDelimited = sentimentDelimited + ranking.RankingName + ","
		}
	}

	sentimentDelimited = strings.Trim(sentimentDelimited, ",")
	err = godotenv.Load(".env")
	if err != nil {
		log.Println("ENV not found!")
	}

	LLMApiKey := os.Getenv("GROQ_API_KEY")
	if LLMApiKey == "" {
		return "", 0, errors.New("Failed to read the LLM API key...")
	}

	promptTemplate := os.Getenv("BASE_PROMPT_TEMPLATE")
	if promptTemplate == "" {
		return "", 0, errors.New("Failed to read the base prompt template...")
	}

	client, err := groq.NewClient(groq.WithAPIKey(LLMApiKey))
	if err != nil {
		return "", 0, err
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	prompt := strings.ReplaceAll(promptTemplate, "{rankings}", sentimentDelimited) + admin

	resp, err := client.Chat.Create(ctx, &types.CreateChatCompletionRequest{
		Model: string(types.ModelLlama31_8BInstant),
		Messages: []types.ChatCompletionMessageParam{
			{
				Role:    types.RoleUser,
				Content: prompt,
			},
		},
		Temperature: option.Ptr(option.Some(0.0)),
	})

	if err != nil {
		return "", 0, err
	}

	if len(resp.Choices) == 0 {
		return "", 0, errors.New("No response received from the LLM...")
	}

	rankingName := strings.TrimSpace(resp.Choices[0].Message.Content)

	for _, ranking := range rankings {
		if strings.EqualFold(ranking.RankingName, rankingName) {
			return ranking.RankingName, ranking.RankingValue, nil
		}
	}

	return "", 0, errors.New("LLM returned an unrecognized ranking...")
}

func GetRankings() ([]models.Ranking, error) {
	var rankings []models.Ranking

	var ctx, cancel = context.WithTimeout(context.Background(), 100*time.Second)
	defer cancel()

	cursor, err := rankingCollection.Find(ctx, bson.M{})
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)
	if err := cursor.All(ctx, &rankings); err != nil {
		return nil, err
	}

	return rankings, nil
}

func GetRecommendedMoveis() gin.HandlerFunc {
	return func(c *gin.Context) {
		userId, err := utils.GetUserIdFromContext(c)

		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"Error: ": "User ID not found in context!"})
			return
		}

		favoriteGenres, err := GetUsersFavoriteGenres(userId)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		if len(favoriteGenres) == 0 {
			c.JSON(http.StatusOK, []models.Movie{})
			return
		}
		err = godotenv.Load(".env")
		if err != nil {
			log.Println("Warning: ENV not found!")
		}

		var recommendedMovieLimitVal int64 = 5

		recommendedMovieLimitStr := os.Getenv("RECOMMENDED_MOVIE_LIMIT")

		if recommendedMovieLimitStr != "" {
			recommendedMovieLimitVal, _ = strconv.ParseInt(recommendedMovieLimitStr, 10, 64)
		}

		findOptions := options.Find()
		findOptions.SetSort(bson.D{{Key: "ranking.ranking_value", Value: 1}})

		findOptions.SetLimit(recommendedMovieLimitVal)

		filter := bson.M{"genre.genre_name": bson.M{"$in": favoriteGenres}}

		var ctx, cancel = context.WithTimeout(context.Background(), 100*time.Second)
		defer cancel()

		cursor, err := movieCollection.Find(ctx, filter, findOptions)

		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error: ": "Failed to fetch recommended movies!"})
			return
		}
		defer cursor.Close(ctx)

		var recommendedMovies []models.Movie
		if err := cursor.All(ctx, &recommendedMovies); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusOK, recommendedMovies)
	}
}

func GetUsersFavoriteGenres(userId string) ([]string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 100*time.Second)
	defer cancel()

	var user struct {
		FavoriteGenres []models.Genre `bson:"favorite_genres"`
	}

	opts := options.FindOne().SetProjection(bson.M{
		"favorite_genres": 1,
		"_id":             0,
	})

	err := userCollection.FindOne(ctx, bson.M{"user_id": userId}, opts).Decode(&user)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return []string{}, nil
		}
		return nil, err // don't swallow other errors
	}

	genreNames := make([]string, 0, len(user.FavoriteGenres))
	for _, g := range user.FavoriteGenres {
		genreNames = append(genreNames, g.GenreName)
	}

	return genreNames, nil
}
