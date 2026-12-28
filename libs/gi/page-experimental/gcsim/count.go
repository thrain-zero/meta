package main

import (
	"fmt"
	"slices"
	"sort"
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
	// Damage instances of talents, to compare them with META's own counts
	Hits map[string]float64 `json:"hits"`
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

// The first rotation starts without any element on the enemy, so it is left out
func count(config string, rotations, runs int) result {
	list, program, err := parser.New(ast.NewFile(), config).Parse()
	if err != nil {
		return result{Error: err.Error()}
	}
	type total struct {
		reaction
		order int
	}
	totals := map[string]*total{}
	hits := map[string]float64{}
	busy := 0.0
	per := 1 / float64((rotations-1)*runs)

	for run := range runs {
		cfg := list.Copy()
		c, err := simulation.NewCore(int64(run+1), false, cfg)
		if err != nil {
			return result{Error: err.Error()}
		}
		evaluator, err := eval.NewEvaluator(ast.NewFile(), program.Copy(), c)
		if err != nil {
			return result{Error: err.Error()}
		}
		sim, err := simulation.New(cfg, evaluator, c)
		if err != nil {
			return result{Error: err.Error()}
		}

		type hit struct {
			frame  int
			key    string
			name   string
			by     []int
			damage float64
		}
		var found []hit
		// The frame each rotation starts at, and that of every action in it
		var starts []int
		var actions []int
		shares := map[string][][]int{}
		keepGoing(c)
		c.Events.Subscribe(event.OnActionExec, func(args ...any) {
			param := args[2].(map[string]int)
			switch args[1].(action.Action) {
			case action.ActionSwap:
				return
			case action.ActionWalk:
				if param["rotation"] > 0 {
					starts = append(starts, c.F)
				}
				return
			case action.ActionJump:
				// The player typed a plunge, so there was something to jump from
				if param["plunge"] > 0 && c.Player.Airborne() == player.Grounded {
					_ = c.Player.SetAirborne(player.AirborneXianyun)
				}
			}
			actions = append(actions, c.F)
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
		c.Events.Subscribe(event.OnSpecialReactionAttack, func(args ...any) {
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
			if !isReaction {
				found = append(found, hit{frame: c.F, key: fmt.Sprintf("%v %v", ai.ActorIndex, ai.Abil)})
				return
			}
			found = append(found, hit{c.F, fmt.Sprintf("%v %v", name, by), name, by, damage})
		}, "meta-damage")

		if _, err := sim.Run(); err != nil {
			text, _, _ := strings.Cut(err.Error(), "\n")
			return result{Error: text}
		}
		if len(starts) != rotations {
			return result{Error: "not all rotations were done"}
		}
		for i, start := range starts[1:] {
			for _, frame := range slices.Backward(actions) {
				if frame >= start && (i+2 == rotations || frame < starts[i+2]) {
					busy += float64(frame-start) * per / 60
					break
				}
			}
		}
		for _, h := range found {
			if h.frame < starts[1] {
				continue
			}
			if h.name == "" {
				hits[h.key] += per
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

	res := result{Reactions: []reaction{}, Seconds: busy, Hits: hits}
	list2 := make([]*total, 0, len(totals))
	for _, t := range totals {
		list2 = append(list2, t)
	}
	sort.Slice(list2, func(i, j int) bool { return list2[i].order < list2[j].order })
	for _, t := range list2 {
		res.Reactions = append(res.Reactions, t.reaction)
	}
	return res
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
