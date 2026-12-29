//go:build js && wasm

// Part of META's reaction counter, Copyright (c) 2026 META. Based on gcsim,
// Copyright (c) 2021 The gcsim contributors. Licensed under the GNU Affero
// General Public License, version 3 or later; see LICENSE.

// Counts the elemental reactions of a team's rotation, and tells what happened
// when, for the META website.
// Everything it simulates is gcsim's work.
package main

import (
	"encoding/json"
	"fmt"
	"syscall/js"
)

func main() {
	js.Global().Set("countReactions", js.FuncOf(
		// countReactions(config: string, rotations: number, runs: number): string
		func(_ js.Value, args []js.Value) (out any) {
			defer func() {
				if r := recover(); r != nil {
					out = marshal(result{Error: fmt.Sprint(r)})
				}
			}()
			return marshal(count(args[0].String(), args[1].Int(), args[2].Int()))
		},
	))
	js.Global().Set("comboTimeline", js.FuncOf(
		// comboTimeline(config: string, rotations: number, watched: string): string
		func(_ js.Value, args []js.Value) (out any) {
			defer func() {
				if r := recover(); r != nil {
					out = marshal(timeline{Error: fmt.Sprint(r)})
				}
			}()
			return marshal(record(args[0].String(), args[1].Int(), args[2].String()))
		},
	))
	<-make(chan struct{})
}

func marshal(res any) string {
	b, err := json.Marshal(res)
	if err != nil {
		return `{"error":"no result"}`
	}
	return string(b)
}
