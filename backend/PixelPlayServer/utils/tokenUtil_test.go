package utils

import (
	"testing"
	"time"

	jwt "github.com/golang-jwt/jwt/v5"
)

func TestValidateRefreshToken(t *testing.T) {
	originalKey := SECRET_REFRESH_KEY
	SECRET_REFRESH_KEY = "test-refresh-key"
	t.Cleanup(func() { SECRET_REFRESH_KEY = originalKey })

	for _, tc := range []struct {
		name    string
		key     string
		method  jwt.SigningMethod
		expires *jwt.NumericDate
		valid   bool
	}{
		{"valid", SECRET_REFRESH_KEY, jwt.SigningMethodHS256, jwt.NewNumericDate(time.Now().Add(time.Hour)), true},
		{"wrong key", "test-access-key", jwt.SigningMethodHS256, jwt.NewNumericDate(time.Now().Add(time.Hour)), false},
		{"expired", SECRET_REFRESH_KEY, jwt.SigningMethodHS256, jwt.NewNumericDate(time.Now().Add(-time.Hour)), false},
		{"missing expiration", SECRET_REFRESH_KEY, jwt.SigningMethodHS256, nil, false},
		{"wrong algorithm", SECRET_REFRESH_KEY, jwt.SigningMethodHS384, jwt.NewNumericDate(time.Now().Add(time.Hour)), false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			token := jwt.NewWithClaims(tc.method, &SignedDetails{
				UserID:           "test-user",
				RegisteredClaims: jwt.RegisteredClaims{ExpiresAt: tc.expires},
			})
			signed, err := token.SignedString([]byte(tc.key))
			if err != nil {
				t.Fatal(err)
			}
			claims, err := ValidateRefreshToken(signed)
			if tc.valid {
				if err != nil || claims == nil || claims.UserID != "test-user" {
					t.Fatalf("expected valid user claims; got %v, %v", claims, err)
				}
			} else if err == nil || claims != nil {
				t.Fatalf("expected rejection; got %v, %v", claims, err)
			}
		})
	}
	if claims, err := ValidateRefreshToken("malformed"); err == nil || claims != nil {
		t.Fatalf("expected malformed token rejection; got %v, %v", claims, err)
	}
}
