package utils

import (
	"github.com/gin-gonic/gin"
	jwt "github.com/golang-jwt/jwt/v5"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestAccessTokenSources(t *testing.T) {
	for _, tc := range []struct {
		header, cookie, want string
		valid                bool
	}{
		{"Bearer abc", "", "abc", true}, {"", "cookie-value", "cookie-value", true},
		{"x", "", "", false}, {"Bearer", "", "", false}, {"Basic abc", "cookie-value", "", false}, {"", "", "", false},
	} {
		c, _ := gin.CreateTestContext(httptest.NewRecorder())
		c.Request = httptest.NewRequest("GET", "/me", nil)
		if tc.header != "" {
			c.Request.Header.Set("Authorization", tc.header)
		}
		if tc.cookie != "" {
			c.Request.AddCookie(&http.Cookie{Name: "access_token", Value: tc.cookie})
		}
		got, err := GetAccessToken(c)
		if (err == nil) != tc.valid || got != tc.want {
			t.Fatalf("header %q: got %q, %v", tc.header, got, err)
		}
	}
}

func TestAccessTokenRequiresExpiryAndCorrectAlgorithm(t *testing.T) {
	old := SECRET_KEY
	SECRET_KEY = "access-test-secret"
	defer func() { SECRET_KEY = old }()
	for _, tc := range []struct {
		method  jwt.SigningMethod
		expires *jwt.NumericDate
		valid   bool
	}{
		{jwt.SigningMethodHS256, jwt.NewNumericDate(time.Now().Add(time.Hour)), true},
		{jwt.SigningMethodHS256, nil, false}, {jwt.SigningMethodHS256, jwt.NewNumericDate(time.Now().Add(-time.Hour)), false},
		{jwt.SigningMethodHS384, jwt.NewNumericDate(time.Now().Add(time.Hour)), false},
	} {
		signed, err := jwt.NewWithClaims(tc.method, &SignedDetails{UserID: "user", RegisteredClaims: jwt.RegisteredClaims{ExpiresAt: tc.expires}}).SignedString([]byte(SECRET_KEY))
		if err != nil {
			t.Fatal(err)
		}
		_, err = ValidateToken(signed)
		if (err == nil) != tc.valid {
			t.Fatalf("unexpected validation result: %v", err)
		}
	}
}
