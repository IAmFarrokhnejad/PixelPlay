package controllers

import (
	"context"
	"github.com/gin-gonic/gin"
	"github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/database"
	"github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/models"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"golang.org/x/crypto/bcrypt"
	"net/http"
	"time"
)

func CurrentUser(client *mongo.Client) gin.HandlerFunc {
	return func(c *gin.Context) {
		ctx, cancel := context.WithTimeout(c, 10*time.Second)
		defer cancel()
		var user models.User
		if err := database.OpenCollection("users", client).FindOne(ctx, bson.M{"user_id": c.GetString("user_id")}).Decode(&user); err != nil {
			c.JSON(401, gin.H{"error": "Session no longer available"})
			return
		}
		c.JSON(200, models.UserResponse{UserID: user.UserID, FirstName: user.FirstName, LastName: user.LastName, Email: user.Email, Role: user.Role, FavoriteGenres: user.FavoriteGenres})
	}
}

func UpdatePreferences(client *mongo.Client) gin.HandlerFunc {
	return func(c *gin.Context) {
		var input struct {
			Genres []models.Genre `json:"favorite_genres" binding:"required,dive"`
		}
		if c.ShouldBindJSON(&input) != nil {
			c.JSON(400, gin.H{"error": "Select your favorite genres"})
			return
		}
		ctx, cancel := context.WithTimeout(c, 10*time.Second)
		defer cancel()
		_, err := database.OpenCollection("users", client).UpdateOne(ctx, bson.M{"user_id": c.GetString("user_id")}, bson.M{"$set": bson.M{"favorite_genres": input.Genres, "updated_at": time.Now()}})
		if err != nil {
			c.JSON(500, gin.H{"error": "Could not save preferences"})
			return
		}
		c.JSON(200, gin.H{"message": "Preferences saved"})
	}
}

func DeleteAccount(client *mongo.Client) gin.HandlerFunc {
	return func(c *gin.Context) {
		var input struct {
			Password string `json:"password" binding:"required"`
		}
		if c.ShouldBindJSON(&input) != nil {
			c.JSON(400, gin.H{"error": "Password is required"})
			return
		}
		ctx, cancel := context.WithTimeout(c, 10*time.Second)
		defer cancel()
		collection := database.OpenCollection("users", client)
		filter := bson.M{"user_id": c.GetString("user_id")}
		var user models.User
		if collection.FindOne(ctx, filter).Decode(&user) != nil || bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(input.Password)) != nil {
			c.JSON(403, gin.H{"error": "Incorrect password"})
			return
		}
		if _, err := collection.DeleteOne(ctx, filter); err != nil {
			c.JSON(500, gin.H{"error": "Could not delete account"})
			return
		}
		c.SetSameSite(http.SameSiteNoneMode)
		c.SetCookie("access_token", "", -1, "/", "", true, true)
		c.SetCookie("refresh_token", "", -1, "/", "", true, true)
		c.JSON(200, gin.H{"message": "Account deleted"})
	}
}
