package controllers

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	jwt "github.com/golang-jwt/jwt/v5"
	"github.com/iamfarrokhnejad/PixelPlay/backend/PixelPlayServer/utils"
)

func TestLogoutRejectsInvalidRequestsBeforeDatabaseAccess(t *testing.T) {
	originalKey := utils.SECRET_REFRESH_KEY
	utils.SECRET_REFRESH_KEY = "logout-test-key"
	t.Cleanup(func() { utils.SECRET_REFRESH_KEY = originalKey })

	sign := func(userID string, expiration time.Time) string {
		t.Helper()
		token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, &utils.SignedDetails{
			UserID:           userID,
			RegisteredClaims: jwt.RegisteredClaims{ExpiresAt: jwt.NewNumericDate(expiration)},
		}).SignedString([]byte(utils.SECRET_REFRESH_KEY))
		if err != nil {
			t.Fatal(err)
		}
		return token
	}

	for _, tc := range []struct {
		name   string
		body   string
		cookie string
		status int
	}{
		{"malformed body", "{", "", http.StatusBadRequest},
		{"missing user ID", "{}", "", http.StatusBadRequest},
		{"empty user ID", `{"user_id":""}`, "", http.StatusBadRequest},
		{"missing cookie", `{"user_id":"user-one"}`, "", http.StatusUnauthorized},
		{"invalid cookie", `{"user_id":"user-one"}`, "malformed", http.StatusUnauthorized},
		{"different user", `{"user_id":"user-one"}`, sign("user-two", time.Now().Add(time.Hour)), http.StatusUnauthorized},
		{"expired cookie", `{"user_id":"user-one"}`, sign("user-one", time.Now().Add(-time.Hour)), http.StatusUnauthorized},
	} {
		t.Run(tc.name, func(t *testing.T) {
			router := gin.New()
			// A nil client ensures rejected requests never access MongoDB.
			router.POST("/logout", LogoutHandler(nil))
			request := httptest.NewRequest(http.MethodPost, "/logout", strings.NewReader(tc.body))
			request.Header.Set("Content-Type", "application/json")
			if tc.cookie != "" {
				request.AddCookie(&http.Cookie{Name: "refresh_token", Value: tc.cookie})
			}
			response := httptest.NewRecorder()
			router.ServeHTTP(response, request)
			if response.Code != tc.status {
				t.Fatalf("expected status %d, got %d: %s", tc.status, response.Code, response.Body.String())
			}
			if len(response.Result().Cookies()) != 0 {
				t.Fatal("rejected request must not modify cookies")
			}
		})
	}
}
