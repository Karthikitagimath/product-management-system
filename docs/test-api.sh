#!/usr/bin/env bash
# Quick smoke test. Usage: ./test-api.sh [base-url]
B=${1:-http://localhost:8080/api/v1/products}
c() { echo; echo "### $1"; shift; curl -s -w '\nHTTP %{http_code}\n' "$@"; }
c "Create (201)"            -X POST $B -H 'Content-Type: application/json' -d '{"productName":"Test Lamp","category":"Home","description":"Desk lamp","price":1299.99,"quantity":7}'
c "Duplicate (409)"        -X POST $B -H 'Content-Type: application/json' -d '{"productName":"test lamp","category":"HOME","price":10,"quantity":1}'
c "Invalid price (400)"    -X POST $B -H 'Content-Type: application/json' -d '{"productName":"X","category":"Y","price":0,"quantity":-1}'
c "List (200)"             $B
c "Get by id (200)"        $B/1
c "Get missing id (404)"   $B/99999
c "Update (200)"           -X PUT $B/1 -H 'Content-Type: application/json' -d '{"productName":"Test Lamp","category":"Home","price":1199.00,"quantity":25}'
c "Category report"        "$B/reports/category?category=home"
c "Price report"           "$B/reports/price?minPrice=100&maxPrice=2000"
c "Invalid price range"    "$B/reports/price?minPrice=500&maxPrice=100"
c "Stock report"           "$B/reports/stock?status=in_stock"
c "Invalid stock status"   "$B/reports/stock?status=FOO"
c "Search"                 "$B/search?name=lam"
c "Delete (204)"           -X DELETE $B/1
