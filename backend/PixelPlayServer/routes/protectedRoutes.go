package routes

import (
	"github.com/gin-gonic/gin"
	controller "github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/controllers"
	"github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/middleware"
	"go.mongodb.org/mongo-driver/v2/mongo"
)

func SetupProtectedRoutes(router *gin.Engine, client *mongo.Client) {
	router.Use(middleware.AuthMiddleware(client))
	router.GET("/me", controller.CurrentUser(client))
	router.PATCH("/me/genres", controller.UpdatePreferences(client))
	router.DELETE("/me", controller.DeleteAccount(client))

	router.GET("/movie/:imdb_id", controller.GetMovie(client))
	router.POST("/addmovie", controller.AddMovie(client))
	router.GET("/recommendedmovies", controller.GetRecommendedMovies(client))
	router.PATCH("/updatereview/:imdb_id", controller.AdminReviewUpdate(client))
}
