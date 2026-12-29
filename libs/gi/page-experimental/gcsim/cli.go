//go:build !js

// Part of META's reaction counter, Copyright (c) 2026 META. Based on gcsim,
// Copyright (c) 2021 The gcsim contributors. Licensed under the GNU Affero
// General Public License, version 3 or later; see LICENSE.

package main

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"strconv"
	"strings"

	"github.com/genshinsim/gcsim/pkg/core"
	"github.com/genshinsim/gcsim/pkg/core/info"
)

func main() {
	in, _ := io.ReadAll(os.Stdin)
	n, _ := strconv.Atoi(os.Args[1])
	r, _ := strconv.Atoi(os.Args[2])
	// Prints what happened when, the rest are the statuses to watch
	if len(os.Args) > 3 && os.Args[3] == "timeline" {
		b, _ := json.Marshal(record(string(in), n, strings.Join(os.Args[4:], "\n")))
		fmt.Println(string(b))
		return
	}
	// Prints every kind of attack once, to find it in META
	if len(os.Args) > 3 {
		seen := map[string]bool{}
		inspect = func(c *core.Core, ai info.AttackInfo) {
			char := c.Player.ByIndex(ai.ActorIndex)
			line := fmt.Sprintf("%v\t%v\t%v\t%v\t%.5f\t%v%v%v\t%.4f\t%.4f", ai.ActorIndex, ai.Abil, talents[ai.AttackTag], ai.Element, ai.Mult, ai.UseHP, ai.UseDef, ai.UseEM, ai.FlatDmg/char.MaxHP(), ai.FlatDmg/char.TotalDef(false))
			if !seen[line] {
				seen[line] = true
				fmt.Fprintln(os.Stderr, line)
			}
		}
	}
	b, _ := json.Marshal(count(string(in), n, r))
	fmt.Println(string(b))
}
