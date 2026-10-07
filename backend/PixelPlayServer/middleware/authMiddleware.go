package middleware

import (
	"context"
	"github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/database"
	"github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/models"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/utils"
)

func AuthMiddleware(client *mongo.Client) gin.HandlerFunc {
	return func(c *gin.Context) {
		token, err := utils.GetAccessToken(c)

		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
			c.Abort()
			return
		}
		if token == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"Error: ": "No token provided!"})
			c.Abort()
			return
		}

		claims, err := utils.ValidateToken(token)

		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"Error: ": "Invalid token!"})
			c.Abort()
			return
		}

		ctx, cancel := context.WithTimeout(c, 10*time.Second)
		defer cancel()
		var user models.User
		if err := database.OpenCollection("users", client).FindOne(ctx, bson.M{"user_id": claims.UserID, "token": token}).Decode(&user); err != nil {
			c.AbortWithStatusJSON(401, gin.H{"error": "Session expired. Please log in again."})
			return
		}
		c.Set("user_id", claims.UserID)
		c.Set("role", claims.Role)
		c.Next()
	}
}
