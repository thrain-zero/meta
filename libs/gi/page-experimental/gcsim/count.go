// Part of META's reaction counter, Copyright (c) 2026 META. Based on gcsim,
// Copyright (c) 2021 The gcsim contributors. Licensed under the GNU Affero
// General Public License, version 3 or later; see LICENSE.

package main

import (
	"errors"
	"fmt"
	"maps"
	"slices"
	"strings"

	"github.com/genshinsim/gcsim/pkg/core"
	"github.com/genshinsim/gcsim/pkg/core/action"
	"github.com/genshinsim/gcsim/pkg/core/attacks"
	"github.com/genshinsim/gcsim/pkg/core/event"
	"github.com/genshinsim/gcsim/pkg/core/info"
	"github.com/genshinsim/gcsim/pkg/core/keys"
	"github.com/genshinsim/gcsim/pkg/core/player"
	"github.com/genshinsim/gcsim/pkg/gcs/ast"
	"github.com/genshinsim/gcsim/pkg/gcs/eval"
	"github.com/genshinsim/gcsim/pkg/gcs/parser"
	"github.com/genshinsim/gcsim/pkg/simulation"
)

type reaction struct {
	// Name of the reaction, as META calls it
	Name string `json:"name"`
	// Positions in the team: who owns the damage, or everyone who shares it
	By []int `json:"by"`
	// Average per rotation
	Count  float64 `json:"count"`
	Damage float64 `json:"damage"`
}

type result struct {
	Error     string     `json:"error,omitempty"`
	Reactions []reaction `json:"reactions"`
	// How long the typed moves really take, without waiting for the next rotation
	Seconds float64 `json:"seconds"`
	// Damage instances of talents
	Hits []talentHit `json:"hits"`
}

type talentHit struct {
	// Position in the team, and gcsim's name for the attack
	By   int    `json:"by"`
	Name string `json:"name"`
	// It can be another one with an infusion
	Element string `json:"element"`
	// Which talent it counts as, see `talents`
	Talent string `json:"talent,omitempty"`
	// Average per rotation
	Count float64 `json:"count"`
	// How many of them caused a reaction that makes the hit itself stronger
	Reacted map[string]float64 `json:"reacted,omitempty"`
}

var talents = map[attacks.AttackTag]string{
	attacks.AttackTagNormal:           "auto",
	attacks.AttackTagExtra:            "charged",
	attacks.AttackTagPlunge:           "plunging",
	attacks.AttackTagElementalArt:     "skill",
	attacks.AttackTagElementalArtHold: "skill",
	attacks.AttackTagElementalBurst:   "burst",
}

// For the command line version, to see more about an attack
var inspect func(c *core.Core, attack info.AttackInfo)

func strongerBy(ai info.AttackInfo) string {
	switch {
	case ai.Amped && ai.AmpType == info.ReactionTypeMelt:
		return "melt"
	case ai.Amped:
		return "vaporize"
	case ai.Catalyzed && ai.CatalyzedType == info.ReactionTypeSpread:
		return "spread"
	case ai.Catalyzed:
		return "aggravate"
	}
	return ""
}

var names = map[attacks.AttackTag]string{
	attacks.AttackTagOverloadDamage:           "overloaded",
	attacks.AttackTagSuperconductDamage:       "superconduct",
	attacks.AttackTagECDamage:                 "electrocharged",
	attacks.AttackTagShatter:                  "shattered",
	attacks.AttackTagSwirlPyro:                "pyroSwirl",
	attacks.AttackTagSwirlHydro:               "hydroSwirl",
	attacks.AttackTagSwirlCryo:                "cryoSwirl",
	attacks.AttackTagSwirlElectro:             "electroSwirl",
	attacks.AttackTagBurningDamage:            "burning",
	attacks.AttackTagBloom:                    "bloom",
	attacks.AttackTagBountifulCore:            "bloom",
	attacks.AttackTagBurgeon:                  "burgeon",
	attacks.AttackTagHyperbloom:               "hyperbloom",
	attacks.AttackTagReactionLunarCharge:      "lunarcharged",
	attacks.AttackTagReactionLunarCrystallize: "lunarcrystallize",
	attacks.AttackTagReactionStellarSwirl:     "stellarswirl",
}

// They fight with little health on purpose
var drains = map[keys.Char]bool{keys.HuTao: true, keys.Xiao: true}

// A combo that takes longer than this is stuck
const maxFrames = 60 * 60 * 20

// Where the config says so, the player waits this many frames before the first
// attack after coming in. Whether a hit melts can depend on a few frames, and
// guides tell players to time them.
const pauseMark = "let pause = 0;"

var pauses = []int{0, 8, 16, 24, 32, 40, 48}

type rotation struct {
	found []hit
	// Damage that Vaporize and Melt added, to tell how good the timing was
	added float64
	busy  int
}

type hit struct {
	key    string
	name   string
	by     []int
	damage float64
	talent talentHit
	react  string
}

// The first rotation starts without any element on the enemy, so it is left out
func count(config string, rotations, runs int) result {
	timings := []int{0}
	if strings.Contains(config, pauseMark) {
		timings = pauses
	}
	type total struct {
		reaction
		order int
	}
	totals := map[string]*total{}
	hits := map[string]*talentHit{}
	busy := 0.0
	per := 1 / float64((rotations-1)*runs)

	for run := range runs {
		// Every rotation is played with the timing that is best for it
		var best []rotation
		var failed error
		for _, pause := range timings {
			timed := strings.Replace(config, pauseMark, fmt.Sprintf("let pause = %v;", pause), 1)
			played, err := play(timed, rotations, run, nil)
			if err != nil {
				failed = err
				continue
			}
			if best == nil {
				best = played
				continue
			}
			for i, r := range played {
				// Critical hits make a small difference too
				if r.added > best[i].added*1.03 {
					best[i] = r
				}
			}
		}
		if best == nil {
			return result{Error: failed.Error()}
		}
		for _, r := range best {
			busy += float64(r.busy) * per / 60
			for _, h := range r.found {
				if h.name == "" {
					t, ok := hits[h.key]
					if !ok {
						t = &h.talent
						t.Reacted = map[string]float64{}
						hits[h.key] = t
					}
					t.Count += per
					if h.react != "" {
						t.Reacted[h.react] += per
					}
					continue
				}
				t, ok := totals[h.key]
				if !ok {
					t = &total{reaction{Name: h.name, By: h.by}, len(totals)}
					totals[h.key] = t
				}
				t.Count += per
				t.Damage += h.damage * per
			}
		}
	}

	res := result{Reactions: []reaction{}, Seconds: busy, Hits: []talentHit{}}
	for _, key := range slices.Sorted(maps.Keys(hits)) {
		res.Hits = append(res.Hits, *hits[key])
	}
	list := slices.SortedFunc(maps.Values(totals), func(a, b *total) int { return a.order - b.order })
	for _, t := range list {
		res.Reactions = append(res.Reactions, t.reaction)
	}
	return res
}

// Plays all rotations once, and returns them without the first one
func play(config string, rotations, run int, watch func(c *core.Core)) (_ []rotation, failed error) {
	defer func() {
		if r := recover(); r != nil {
			failed = fmt.Errorf("%v", r)
		}
	}()
	cfg, program, err := parser.New(ast.NewFile(), config).Parse()
	if err != nil {
		return nil, err
	}
	c, err := simulation.NewCore(int64(run+1), false, cfg)
	if err != nil {
		return nil, err
	}
	evaluator, err := eval.NewEvaluator(ast.NewFile(), program, c)
	if err != nil {
		return nil, err
	}
	sim, err := simulation.New(cfg, evaluator, c)
	if err != nil {
		return nil, err
	}

	var played []rotation
	// The frame this rotation started at
	start := 0
	add := func(h hit) {
		if len(played) > 0 {
			last := &played[len(played)-1]
			last.found = append(last.found, h)
		}
	}
	shares := map[string][][]int{}
	keepGoing(c)
	if watch != nil {
		watch(c)
	}
	c.Events.Subscribe(event.OnActionExec, func(args ...any) {
		param := args[2].(map[string]int)
		switch args[1].(action.Action) {
		case action.ActionSwap:
			return
		case action.ActionWalk:
			if param["rotation"] > 0 {
				played = append(played, rotation{})
				start = c.F
			}
			return
		case action.ActionJump:
			// The player typed a plunge, so there was something to jump from
			if param["plunge"] > 0 && c.Player.Airborne() == player.Grounded {
				_ = c.Player.SetAirborne(player.AirborneXianyun)
			}
		}
		if len(played) > 0 {
			played[len(played)-1].busy = c.F - start
		}
	}, "meta-actions")
	c.Events.Subscribe(event.OnTick, func(...any) {
		if c.F > maxFrames {
			panic("the combo never ends")
		}
		for _, char := range c.Player.Chars() {
			// Players keep their team alive. Some attacks need the health.
			if char.CurrentHPRatio() < 0.6 && !drains[char.Base.Key] {
				char.SetHPByRatio(1)
			}
			// Lauma can only hold her Skill with Dew. The player typed it.
			if char.Base.Key == keys.Lauma && c.Player.Dew() <= 0 {
				c.Player.SetVerdantDew(1)
			}
		}
	}, "meta-limit")
	// Lunar and Stellar damage is shared. Every share is announced, the one
	// attack comes later.
	c.Events.Subscribe(event.OnSpecialReactionContrib, func(args ...any) {
		ai := args[1].(*info.AttackEvent).Info
		name := specialName(c, ai)
		list := shares[ai.Abil]
		last := len(list) - 1
		// Shares come in team order, so a lower place starts the next attack
		if last < 0 || list[last][len(list[last])-1] >= ai.ActorIndex || list[last][0] != level(name) {
			shares[ai.Abil] = append(list, []int{level(name), ai.ActorIndex})
			return
		}
		list[last] = append(list[last], ai.ActorIndex)
	}, "meta-shares")
	c.Events.Subscribe(event.OnEnemyDamage, func(args ...any) {
		ai := args[1].(*info.AttackEvent).Info
		damage := args[2].(float64)
		name, isReaction := names[ai.AttackTag]
		by := []int{ai.ActorIndex}
		if list := shares[ai.Abil]; isReaction && len(list) > 0 {
			by = list[0][1:]
			if list[0][0] > 0 {
				name = fmt.Sprintf("%v_vortex%v", name, list[0][0])
			}
			shares[ai.Abil] = list[1:]
		}
		if damage <= 0 || ai.ActorIndex < 0 {
			return
		}
		if ai.Amped && len(played) > 0 {
			played[len(played)-1].added += damage * (1 - 1/ai.AmpMult)
		}
		if !isReaction {
			if inspect != nil {
				inspect(c, ai)
			}
			add(hit{
				key:    fmt.Sprintf("%v %v %v", ai.ActorIndex, ai.Abil, ai.Element),
				talent: talentHit{By: ai.ActorIndex, Name: ai.Abil, Element: ai.Element.String(), Talent: talents[ai.AttackTag]},
				react:  strongerBy(ai),
			})
			return
		}
		add(hit{key: fmt.Sprintf("%v %v", name, by), name: name, by: by, damage: damage})
	}, "meta-damage")

	if _, err := sim.Run(); err != nil {
		text, _, _ := strings.Cut(err.Error(), "\n")
		return nil, errors.New(text)
	}
	if len(played) != rotations {
		return nil, errors.New("not all rotations were done")
	}
	return played[1:], nil
}

// What the player typed counts, also with a weapon that ends a cooldown
func keepGoing(c *core.Core) {
	c.Events.Subscribe(event.OnActionFailed, func(args ...any) {
		index, act, reason := args[0].(int), args[1].(action.Action), args[3].(action.Failure)
		switch reason {
		case action.SkillCD, action.BurstCD:
			c.Player.ByIndex(index).ResetActionCooldown(act)
		case action.InsufficientStamina:
			c.Player.Stam = 240
		case action.SwapCD:
			// The Wanderer has to land first
			char := c.Player.ByIndex(index)
			if char.Base.Key == keys.Wanderer && char.StatusIsActive("windfavored-state") {
				char.DeleteStatus("windfavored-state")
				c.Player.SwapCD = 26
			}
		}
	}, "meta-cooldowns")
}

// A Stellar Swirl vortex is stronger with three stacks
func specialName(c *core.Core, ai info.AttackInfo) string {
	if ai.Abil != "Stellar Swirl Detonation" {
		return ai.Abil
	}
	if c.Flags.Custom["stellar-swirl-stacks"] >= 3 {
		return "vortex2"
	}
	return "vortex1"
}

func level(name string) int {
	switch name {
	case "vortex1":
		return 1
	case "vortex2":
		return 2
	}
	return 0
}
