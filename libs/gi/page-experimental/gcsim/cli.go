//go:build !js

package main

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"strconv"
)

func main() {
	in, _ := io.ReadAll(os.Stdin)
	n, _ := strconv.Atoi(os.Args[1])
	r, _ := strconv.Atoi(os.Args[2])
	b, _ := json.Marshal(count(string(in), n, r))
	fmt.Println(string(b))
}
