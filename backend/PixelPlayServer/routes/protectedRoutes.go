package routes

import (
	"github.com/gin-gonic/gin"
	controller "github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/controllers"
	"github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/middleware"
)

func SetupProtectedRoutes(router *gin.Engine) {
	router.Use(middleware.AuthMiddleware())

	router.GET("/movie/:imdb_id", controller.GetMovie())
	router.POST("/addmovie", controller.AddMovie())
	router.GET("/recommendedmovies", controller.GetRecommendedMoveis())
	router.PATCH("/updatereview/:imdb_id", controller.AdminReviewUpdate())

}
