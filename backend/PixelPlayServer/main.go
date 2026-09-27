package main

import (
	"fmt"

	"github.com/gin-gonic/gin"

	"github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/routes"
)

func main() {
	router := gin.Default()
	router.GET("/hello", func(c *gin.Context) {
		c.String(200, "Hello, PixelPlay")
	})

	routes.SetupUnprotectedRoutes(router)
	routes.SetupProtectedRoutes(router)

	if err := router.Run(":8080"); err != nil {
		fmt.Println("Failed to start server", err)
	}
}
