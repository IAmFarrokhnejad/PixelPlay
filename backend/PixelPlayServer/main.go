package main

import (
	"github.com/gin-gonic/gin"

	controller "github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/controllers"
)

func main() {
	router := gin.Default()
	router.GET("/hello", func(c *gin.Context) {
		c.String(200, "Hello, PixelPlay")
	})

	router.GET("/movies", controller.GetMovies())

	if err := router.Run(":8080"); err != nil {

	}
}
