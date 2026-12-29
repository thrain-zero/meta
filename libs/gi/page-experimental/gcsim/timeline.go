// Part of META's reaction counter, Copyright (c) 2026 META. Based on gcsim,
// Copyright (c) 2021 The gcsim contributors. Licensed under the GNU Affero
// General Public License, version 3 or later; see LICENSE.

package main

import (
	"fmt"
	"math"
	"reflect"
	"slices"
	"strings"

	"github.com/genshinsim/gcsim/pkg/core"
	"github.com/genshinsim/gcsim/pkg/core/action"
	"github.com/genshinsim/gcsim/pkg/core/attacks"
	"github.com/genshinsim/gcsim/pkg/core/attributes"
	"github.com/genshinsim/gcsim/pkg/core/event"
	"github.com/genshinsim/gcsim/pkg/core/info"
	"github.com/genshinsim/gcsim/pkg/core/player/character"
	"github.com/genshinsim/gcsim/pkg/enemy"
	"github.com/genshinsim/gcsim/pkg/reactable"
)

// What happened when, for META to tell which buffs are active
type timeline struct {
	Error string `json:"error,omitempty"`
	// Frames at which a rotation starts, and the last frame
	Starts []int `json:"starts"`
	End    int   `json:"end"`
	// Energy that everyone's Elemental Burst costs
	Costs []float64 `json:"costs"`
	// Every one is [frame, kind, who, ...]. Who is a position in the team.
	//
	//	a: action, name, parameters; s: swap, to whom
	//	d: damage, attack, element, talent or reaction, amount,
	//	   elements on the enemy before it, when it took its owner's stats
	//	r: reaction, its name; h: healing, whom; l: HP lost; b: Bond of Life changed
	//	p: shield made; n: Nightsoul Burst; c: Nightsoul points spent
	//	m: Moondrift Harmony; g: particle caught; k: construct made; e: Energy changed
	//	w: a watched status changed, its place in the list, on or off or a number
	//
	// About the enemy or whoever is on the field, so who is -1:
	//
	//	u: elements on the enemy; q: shielded or not; o: in a Polestar Field or not
	Events [][]any `json:"events"`
}

var reactionEvents = map[event.Event]string{
	event.OnOverload:           "overloaded",
	event.OnSuperconduct:       "superconduct",
	event.OnMelt:               "melt",
	event.OnVaporize:           "vaporize",
	event.OnFrozen:             "frozen",
	event.OnElectroCharged:     "electrocharged",
	event.OnSwirlHydro:         "swirl-hydro",
	event.OnSwirlCryo:          "swirl-cryo",
	event.OnSwirlElectro:       "swirl-electro",
	event.OnSwirlPyro:          "swirl-pyro",
	event.OnCrystallizeHydro:   "crystallize-hydro",
	event.OnCrystallizeCryo:    "crystallize-cryo",
	event.OnCrystallizeElectro: "crystallize-electro",
	event.OnCrystallizePyro:    "crystallize-pyro",
	event.OnAggravate:          "aggravate",
	event.OnSpread:             "spread",
	event.OnQuicken:            "quicken",
	event.OnBloom:              "bloom",
	event.OnHyperbloom:         "hyperbloom",
	event.OnBurgeon:            "burgeon",
	event.OnBurning:            "burning",
	event.OnLunarCharged:       "lunarcharged",
	event.OnLunarBloom:         "lunarbloom",
	event.OnLunarCrystallize:   "lunarcrystallize",
	event.OnStellarConduct:     "stellarconduct",
	event.OnStellarSwirl:       "stellarswirl",
	event.OnShatter:            "shattered",
}

// Damage of a talent that counts as a reaction's
var direct = map[attacks.AttackTag]string{
	attacks.AttackTagDirectLunarCharged:     "lunarcharged",
	attacks.AttackTagDirectLunarBloom:       "lunarbloom",
	attacks.AttackTagDirectLunarCrystallize: "lunarcrystallize",
	attacks.AttackTagDirectStellarConduct:   "stellarconduct",
	attacks.AttackTagDirectStellarSwirl:     "stellarswirl",
}

// How often states are looked at, in frames
const lookEvery = 6

// record plays the rotations once. watched has a line for everything about a
// character to follow: "0 status bennett-field", "1 condition fanfare",
// "2 field a4Stacks", "0 flag polestar-field-stacks", "2 own guidance-of-theosis" (only on the character),
// "2 active guidance-of-theosis" (only on whoever is on the field), "2 tag detector-stacks" or "3 bond -".
func record(config string, rotations int, watched string) timeline {
	timings := []int{0}
	if strings.Contains(config, pauseMark) {
		timings = pauses
	}
	res := timeline{Error: "nothing was played"}
	best := -1.0
	for _, pause := range timings {
		timed := strings.Replace(config, pauseMark, fmt.Sprintf("let pause = %v;", pause), 1)
		one := timeline{Starts: []int{}, Events: [][]any{}}
		played, err := play(timed, rotations, 0, func(c *core.Core) { follow(c, &one, watched) })
		if err != nil {
			if best < 0 {
				res = timeline{Error: err.Error()}
			}
			continue
		}
		added := 0.0
		for _, r := range played {
			added += r.added
		}
		if best < 0 || added > best*1.03 {
			best, res = added, one
		}
	}
	return res
}

// taken: when the attack took the stats of its owner
func taken(c *core.Core, ae *info.AttackEvent) int {
	if ae.Snapshot.SourceFrame > 0 && ae.Snapshot.SourceFrame <= c.F {
		return ae.Snapshot.SourceFrame
	}
	return c.F
}

func follow(c *core.Core, res *timeline, watched string) {
	add := func(kind string, who int, more ...any) {
		res.Events = append(res.Events, append([]any{c.F, kind, who}, more...))
	}
	c.Events.Subscribe(event.OnActionExec, func(args ...any) {
		who, act, param := args[0].(int), args[1].(action.Action), args[2].(map[string]int)
		if act == action.ActionWalk && param["rotation"] > 0 {
			res.Starts = append(res.Starts, c.F)
		}
		if act == action.ActionWalk || act == action.ActionSwap || act == action.ActionJump {
			return
		}
		hold := 0
		if param["hold"] > 0 || param["counter"] > 0 {
			hold = 1
		}
		add("a", who, act.String(), hold)
	}, "meta-line-actions")
	c.Events.Subscribe(event.OnCharacterSwap, func(args ...any) {
		add("s", args[0].(int), args[1].(int))
	}, "meta-line-swap")
	// The elements on the enemy when the last hit landed, before it reacted
	before := ""
	c.Events.Subscribe(event.OnEnemyHit, func(...any) {
		before, _ = auras(c)
	}, "meta-line-hit")
	c.Events.Subscribe(event.OnEnemyDamage, func(args ...any) {
		ae := args[1].(*info.AttackEvent)
		ai := ae.Info
		damage := args[2].(float64)
		if ai.ActorIndex < 0 {
			return
		}
		talent := talents[ai.AttackTag]
		if name, ok := names[ai.AttackTag]; ok {
			talent = "reaction-" + name
		} else if name, ok := direct[ai.AttackTag]; ok {
			talent = "reaction-" + name
		}
		add("d", ai.ActorIndex, ai.Abil, ai.Element.String(), talent, int(damage), before, taken(c, ae))
	}, "meta-line-damage")
	for e, name := range reactionEvents {
		c.Events.Subscribe(e, func(args ...any) {
			if _, ok := args[0].(*enemy.Enemy); !ok {
				return
			}
			add("r", args[1].(*info.AttackEvent).Info.ActorIndex, name)
		}, "meta-line-"+name)
	}
	c.Events.Subscribe(event.OnHeal, func(args ...any) {
		add("h", args[0].(*info.HealInfo).Caller, args[1].(int))
	}, "meta-line-heal")
	c.Events.Subscribe(event.OnPlayerHPDrain, func(args ...any) {
		add("l", args[0].(*info.DrainInfo).ActorIndex)
	}, "meta-line-drain")
	c.Events.Subscribe(event.OnHPDebt, func(args ...any) {
		if args[1].(float64) != 0 {
			add("b", args[0].(int))
		}
	}, "meta-line-debt")
	c.Events.Subscribe(event.OnShielded, func(args ...any) {
		if s, ok := args[0].(interface{ ShieldOwner() int }); ok {
			add("p", s.ShieldOwner())
		}
	}, "meta-line-shield")
	c.Events.Subscribe(event.OnNightsoulBurst, func(args ...any) {
		add("n", args[1].(*info.AttackEvent).Info.ActorIndex)
	}, "meta-line-nightsoul")
	c.Events.Subscribe(event.OnNightsoulConsume, func(args ...any) {
		add("c", args[0].(int))
	}, "meta-line-points")
	c.Events.Subscribe(event.OnMoondriftHarmony, func(args ...any) {
		add("m", args[1].(*info.AttackEvent).Info.ActorIndex)
	}, "meta-line-moondrift")
	c.Events.Subscribe(event.OnParticleReceived, func(...any) {
		add("g", c.Player.Active())
	}, "meta-line-particle")
	c.Events.Subscribe(event.OnConstructSpawned, func(...any) {
		add("k", c.Player.Active())
	}, "meta-line-construct")

	type look struct {
		who  int
		kind string
		name string
	}
	var looks []look
	for _, line := range strings.Split(watched, "\n") {
		var l look
		if n, _ := fmt.Sscan(line, &l.who, &l.kind, &l.name); n == 3 {
			looks = append(looks, l)
		}
	}
	for _, char := range c.Player.Chars() {
		res.Costs = append(res.Costs, char.EnergyMax)
	}
	last := map[string]any{}
	change := func(key string, value any, put func()) {
		if last[key] != value {
			last[key] = value
			put()
		}
	}
	c.Events.Subscribe(event.OnTick, func(...any) {
		res.End = c.F
		if c.F%lookEvery != 0 {
			return
		}
		active := c.Player.Active()
		if elements, ok := auras(c); ok {
			change("u", elements, func() { add("u", -1, elements) })
		}
		shielded := c.Player.Shields.CharacterIsShielded(active, active)
		change("q", shielded, func() { add("q", -1, shielded) })
		polestar := c.Player.ActiveChar().StatusIsActive(reactable.PolestarFieldKey)
		change("o", polestar, func() { add("o", -1, polestar) })
		for i, l := range looks {
			if l.who < 0 || l.who >= len(c.Player.Chars()) {
				continue
			}
			char := c.Player.ByIndex(l.who)
			var value any
			switch l.kind {
			case "status":
				value = isActive(c, char, l.name)
			case "own":
				value = char.StatusIsActive(l.name)
			case "active":
				value = c.Player.ActiveChar().StatusIsActive(l.name)
			case "field":
				got, ok := counter(char, l.name)
				if !ok {
					continue
				}
				value = got
			case "flag":
				value = c.Flags.Custom[l.name]
			case "tag":
				value = char.Tag(l.name)
			case "bond":
				// percent of Max HP
				value = int(char.CurrentHPDebt() / char.MaxHP() * 100)
			case "hp":
				// percent as well, of whoever is on the field for "active"
				if l.name == "active" {
					value = int(c.Player.ActiveChar().CurrentHPRatio() * 100)
				} else {
					value = int(char.CurrentHPRatio() * 100)
				}
			case "cons":
				value = char.Base.Cons
			case "condition":
				got, ok := condition(char, l.name)
				if !ok {
					continue
				}
				value = got
			}
			change(fmt.Sprint(i), value, func() { add("w", l.who, i, value) })
		}
	}, "meta-line-states")
}

// isActive: a status or buff of the character, of the whole team, of whoever is
// on the field or of the enemy
func isActive(c *core.Core, char *character.CharWrapper, name string) bool {
	if char.StatusIsActive(name) || c.Status.Duration(name) > 0 || c.Player.ActiveChar().StatusIsActive(name) {
		return true
	}
	t, ok := c.Combat.PrimaryTarget().(*enemy.Enemy)
	return ok && t.StatusIsActive(name)
}

// condition asks the character, which may not know the answer
func condition(char *character.CharWrapper, name string) (value any, ok bool) {
	defer func() {
		if recover() != nil {
			ok = false
		}
	}()
	value, err := char.Condition(strings.Split(name, "."))
	return value, err == nil
}

// counter reads a number that a character keeps for itself, such as "a4Stacks"
func counter(char *character.CharWrapper, name string) (float64, bool) {
	v := reflect.Indirect(reflect.ValueOf(char.Character))
	if v.Kind() != reflect.Struct {
		return 0, false
	}
	switch v = v.FieldByName(name); {
	case !v.IsValid():
		return 0, false
	case v.CanInt():
		return float64(v.Int()), true
	case v.CanFloat():
		return math.Round(v.Float()), true
	case v.Kind() == reflect.Bool && v.Bool():
		return 1, true
	}
	return 0, v.Kind() == reflect.Bool
}

func auras(c *core.Core) (string, bool) {
	t, ok := c.Combat.PrimaryTarget().(*enemy.Enemy)
	if !ok {
		return "", false
	}
	var found []string
	for _, ele := range []attributes.Element{
		attributes.Pyro, attributes.Hydro, attributes.Electro, attributes.Cryo, attributes.Dendro, attributes.Frozen, attributes.Quicken,
	} {
		if t.AuraContains(ele) {
			found = append(found, ele.String())
		}
	}
	if t.IsBurning() {
		found = append(found, "burning")
	}
	slices.Sort(found)
	return strings.Join(found, ","), true
}
