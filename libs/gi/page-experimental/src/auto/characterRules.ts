/**
 * When the conditions of characters are met, by the key that owns them. The
 * language is explained in `rules.ts`.
 */
const radiance = (names: 'on' | 'sc') =>
  `${names}=polestar | ss=team.react:stellarswirl 8s`
const traveler = `lockedPassive quest
  traveleranemo quest
  travelergeo quest
  travelerelectro quest
  travelerdendro quest
  travelerhydro quest
  travelerpyro quest
  travelercryo quest
  bonusCanned quest
  bonusSkirk1 quest
  bonusSkirk2 quest
  bonusSkirk3 quest`

export const characterRules: Record<string, string> = {
  Aino: `c1AfterSkillOrBurst E,Q 15s >both
    c6AfterBurst Q 15s >active`,
  Albedo: `p1EnemyHp ask:enemyHp
    c1LockAfterSkill E 20s
    skillInField cond:elevator
    c4LockAfterJump ask:position
    c6Crystallize team.react:crystallize,team.react:lunarcrystallize 15s >active
    burstUsed Q 10s
    c2Stacks atQ field:c2stacks 3s ~burst
    c6LockAfterDestroy Q 20s
    a1LockSilver E 20s
    lockHomework quest
    lockCreateSolar E 20s
    lockCreateSilver hit:E 20s`,
  Alhaitham: `withMirrors field:mirrorCount:>=1
    mirrorsConsumed atQ field:mirrorCount 15s zero
    debateStacks cond:c2-stacks
    excessMirror Q 6s`,
  Aloy: `coil rush=status:rushingice | coil3=cond:coil:>=3 | coil2=cond:coil:>=2 | coil1=cond:coil:>=1
    A1 status:aloy-a1
    A4 status:rushingice every1s x10`,
  Alyosha: `skillPrecision field:skillStacks >active
    a0StellarRadianceSc polestar`,
  Amber: `C6 Q 10s
    A4 ask:weakspot`,
  Anastasya: `blessing love=status:anastasya-skill-tap | honor=status:anastasya-skill-hold
    newWorld status:anastasya-burst-love
    sealed cond:sealed:>=1 8s
    a0StellarRadiance ${radiance('sc')}`,
  AratakiItto: `passive1 hit:C 3s x3 ~charged
    burst status:itto-q
    constellation4 status:itto-c4`,
  Arlecchino: `bondPercent bond:
    c6AfterSkill E 20s
    c2AfterAbsorb C 15s`,
  Baizhu: `a4AfterHeal status:baizhu-a4 >active
    c4AfterBurst Q 15s
    a1HpStatus above=hp:active:>=50 | ask:hp`,
  Barbara: `skill status:barbara-e >active
    c2 status:barbara-c2 >active`,
  Beidou: `Ascension4 hE 10s | ask:enemy
    burst status:beidouburst >active
    lockRevelation quest
    lockStellarRadianceSc polestar`,
  Bennett: `activeInArea status:bennett-field >active
    underHP ask:hp`,
  Candace: `c2AfterSkillHit hit:E 15s
    afterBurst status:candace-q`,
  Charlotte: `c2Hit 1=hit:E 12s
    c4Marked status:charlotte-e,status:charlotte-hold-e`,
  Chasca: `a1InMultitarget cond:nightsoul.state
    c6FatalRounds status:chasca-c6`,
  Chevreuse: `a4AfterBall status:chev-a4
    c6AfterHealStacks E 18s x3 every2s
    a1AfterOverload team.react:overloaded 6s`,
  Chiori: `a1Infusion E 5s & field:a1Triggered ~normal+charged+plunging
    a4Construct team.construct 20s`,
  Chongyun: `skill status:chongyunfield >active
    asc4 status:chongyun-a4
    c6 ask:enemyHp`,
  Citlali: `c6NsConsumed cond:c6-stacks
    a1NsFreezeMelt status:citlali-a1-hydro,status:citlali-a1-pyro
    c1BladeConsume cond:stellar-blade:>=1 >others
    c2ShieldEleMas status:citlali-c2-em >active`,
  Clorinde: `c6AfterSkill E 12s
    c4BondPercent bond: ~burst
    a1Reactions team.react:electro 15s x3
    a4BondChanges bond 15s x2`,
  Collei: `afterBurst Q 12s
    offField offfield`,
  Columbina: `burstDomain status:columbina-q
    a1Stacks cond:a1-stacks
    c2Brilliance status:columbina-c2
    c2Lunarcharged status:columbina-c2 & team.react:lunarcharged 8s >active
    c2Lunarbloom status:columbina-c2 & team.react:lunarbloom 8s >active
    c2Lunarcrystallize status:columbina-c2 & team.react:lunarcrystallize 8s >active
    c4Buff ask:part
    c6Lunarcharged status:columbina-q & team.react:lunarcharged 8s
    c6Lunarbloom status:columbina-q & team.react:lunarbloom 8s
    c6Lunarcrystallize status:columbina-q & team.react:lunarcrystallize 8s`,
  Cyno: `a1Judication status:cyno-a1-dmg ~skill
    afterBurst status:cyno-q
    lockRevelation quest
    lockStellarRadianceSc polestar
    c1Together status:cyno-together-we-rise
    c2NormHitStacks hit:N 4s x5 /0.1
    c2TeamHit team.hit:N+C 20s x5 /0.1 & status:cyno-together-we-rise ~stellarconduct`,
  Dahlia: `burstActive status:dahlia-favonian-favor >active
    c2BurstConsumed ask:damage`,
  Danica: `form guard=cond:form:=1 | cleaner=cond:form:=2
    burst status:danica-burst
    anchor status:danica-skill
    a4Stacks field:a4Stacks
    a0StellarRadiance polestar
    c2Chorus E 20s`,
  Dehya: `c2InField ask:damage
    c6CritStacks field:c6Count ~burst`,
  Diluc: `DilucC6 E 6s
    Burst Q 12s
    DilucC1 ask:enemyHp
    DilucC2 ask:damage`,
  Diona: `Ascension1 E 12s & shielded >active
    Constellation6 higher=status:diona-q >active
    lockRevelation quest
    lockStellarRadianceSc ${radiance('on')}`,
  Dori: `c6AfterSkill E 3s
    c4BelowHp ask:hp
    c4BelowEner ask:energy`,
  Durin: `burstForm white=status:durin-burst-white | dark=status:durin-burst-black
    a1WhiteDendro status:durin-burst-white,status:durin-burst-black & team.react:burning 6s,aura:burning 6s
    a1WhiteElectro status:durin-burst-white,status:durin-burst-black & team.react:overloaded 6s
    a1WhiteAnemo status:durin-burst-white,status:durin-burst-black & team.react:swirl-pyro 6s
    a1WhiteGeo status:durin-burst-white,status:durin-burst-black & team.react:crystallize-pyro 6s
    a4Stack field:a4stacks:>=1 ~burst
    lockHomework quest
    c1Stacks Q 20s
    c2AfterBurst Q 20s
    c2Hydro Q 20s & team.react:vaporize 6s
    c2Cryo Q 20s & team.react:melt 6s
    c6LightBurstHit status:durin-burst-white & hit:Q 6s`,
  Emilie: `a4Burning aura:burning
    c2Hit hit:E+Q 10s
    c6Fragrance status:emilie-c6`,
  Escoffier: `a4SkillBurstHit hit:E+Q 12s
    c1AfterSkillBurst E,Q 15s
    c2Stacks cond:c2-count:>=1 >active`,
  Eula: `Grimheart field:grimheartStacks
    grimheartConsumed athE field:grimheartStacks:>=1 7s
    LightfallSword field:burstCounter peak ~burst
    LightfallSwordC4 ask:enemyHp
    TidalIllusion athE field:grimheartStacks 18s`,
  Faruzan: `burstBenefit status:faruzan-q-dmg-bonus
    burstHit status:faruzan-q-shred
    a4Active status:faruzan-q-dmg-bonus
    c6Crit status:faruzan-q-dmg-bonus`,
  Fischl: `lockHomework quest
    lockOverload status:oz-active & team.react:overloaded 10s >both
    lockEcLc status:oz-active & team.react:electrocharged,team.react:lunarcharged 10s >both
    lockC6Oz status:oz-active`,
  Flins: 'c2AfterElectro hit:any.electro 7s & onfield 7s',
  Freminet: `a4AfterShatter react:shattered 5s
    stalk status:freminet-stalking
    c4C6Stacks react:frozen,react:shattered,react:superconduct,react:stellarconduct 6s x3 /0.3`,
  Furina: `c6 E 10s ~normal+charged+plunging
    c6Pneuma E 10s & cond:ousia:=0 ~normal+charged+plunging
    skillHpConsumeStacks 4=E 30s ~skill
    burstFanfare cond:fanfare
    c2Overstack cond:fanfare over400`,
  Gaming: `a4HpState above=hp:>=50 | ask:hp
    c2Overheal status:gaming-c2`,
  Ganyu: `A1 hit:C 5s ~charged
    C1 hit:C 6s
    A4 status:ganyu-field >active
    C4 status:ganyu-field every3s x5 first`,
  Gorou: `inField status:gorou-e-defbuff,status:gorou-q-glory >active
    afterBurst Q 12s
    afterSkillBurst E,Q 12s`,
  HuTao: `GuideToAfterlifeVoyage status:paramita
    FlutterBy status:hutao-a1 >others
    SanguineRouge hp:<=50 | ask:hp
    GardenOfEternalRest ask:defeat
    ButterflysEmbrace ask:hp`,
  Iansan: `burstNs status:iansan-burst-buff & cond:nightsoul.state >active
    a1Precise status:precise-movement
    c6Extreme status:iansan-c6 >active`,
  Illuga: `burstSong status:haunted-night-oriole-song >active
    a1AfterSkillBurst E,Q 20s >others
    c4BurstActive status:haunted-night-oriole-song >active`,
  Ifa: `a1Essentials ask:amount
    a4NsBurst team.nsburst 10s
    c4AfterBurst Q 15s`,
  Ineffa: `a4AfterBurst Q 20s
    c1AfterShield shieldmade 20s`,
  Jahoda: `a4Heal Q 12s & heal 6s >active
    c6FlaskFull status:jahoda-c6`,
  Jean: `c1 hE 1s ~skill
    c4 status:jean-c4
    c6 status:jean-q >active
    c2 particle 15s`,
  Kachina: `c4Opponents 1=status:kachina-turbo-drill-field >active
    a1NightsoulBurst team.nsburst 12s`,
  KaedeharaKazuha: `skillAbsorption absorb:P
    burstAbsorption absorb:Q
    c2 Q 9s
    c2p Q 9s >active
    swirlhydro react:swirl-hydro 8s
    swirlpyro react:swirl-pyro 8s
    swirlcryo react:swirl-cryo,react:stellarswirl 8s
    swirlelectro react:swirl-electro 8s
    c6 E 5s`,
  Kaeya: 'CryoC1 aura:cryo+frozen',
  KamisatoAyaka: `afterSkillA1 E 6s
    afterBurst hit:Q 6s
    afterSprint D 5s
    afterApplySprint D 10s
    C6 status:ayaka-c6`,
  KamisatoAyato: `skillStacks field:stacks
    c1OppHp ask:enemyHp
    burstInArea status:ayato-burst >active
    c4AfterBurst Q 15s`,
  Kaveh: `c1AfterSkill hit:E 3s
    afterBurst status:kaveh-q
    a4Stacks status:kaveh-q & field:a4Stacks`,
  Keqing: `afterRecast status:keqinginfuse
    afterBurst status:keqing-a4
    afterReact react:electro 10s
    c6Stack hit:N 8s + hit:C 8s + hit:E 8s + hit:Q 8s`,
  Kinich: `a4Stacks atE tag:hunters-experience 2s ~skill
    c2Hit hit:E 6s
    c2FirstHit ask:part`,
  Kirara: 'c6AfterSkillBurst E,Q 15s',
  Klee: `lockHomework quest
    lockBadge hit:N 20s + hit:E 20s + hit:Q 20s
    lockC1 hit:N+E+Q 12s
    ExplosiveFrags hit:E 10s
    BlazingDelight Q 25s`,
  KujouSara: `TenguJuuraiAmbush status:sara-attack-buff >active
    c6 status:sara-c6 >active`,
  KukiShinobu: `underHP ask:hp
    c6Trigger ask:hp`,
  LanYan: 'c4AfterBurst Q 12s',
  Lauma: `skillVerdantDew 3=hE 3s ~skill
    skillAfterHit hit:E 10s
    burstPaleHymn status:lauma-pale-hymn-burst
    a1AfterSkill E 20s`,
  Layla: `a1Stacks field:a1Stack >active
    c4Active hit:E 3s >active`,
  Linnea: `a1Lumi status:linnea-a1,E 25s
    c1TeamStacks field:c1Stacks:>=1
    c1LumiStacks ask:part
    c2Moondrift team.moondrift 8s
    c4Moondrift team.moondrift 5s >both`,
  Lisa: `LisaA4 hit:Q 10s
    LisaC2 hE 3s`,
  Lohen: `willConsumed atE,Q cond:will-to-win 2s ~skill+burst
    a4MasterCryo status:lohen-masterstroke & others.react:cryo 8s
    a0HighSpirits status:lohen-high-spirits
    lockHomework quest
    lockBuff atE,Q cond:will-to-win:>=50 6s
    c2Blade status:lohen-c2-em >others
    c6BurstMaster status:lohen-masterstroke & Q 3s ~burst`,
  Lynette: `c6AfterThrust E 6s
    burstAbsorb absorb:Q
    a1AfterBurst Q 10s`,
  Lyney: `a1DrainHp drain 5s ~charged
    propStacks atE field:propSurplusStacks 2s ~skill
    a4AffectedByPyro aura:pyro
    c2Stacks onfield every2s x3
    c4Hit hit:C 6s`,
  Mavuika: `burstSpirit atQ cond:fightingspirit 10s
    a4TimeSinceBurst since:Q
    a1NsBurst team.nsburst 10s
    c1GainSpirit status:mavuika-c1
    c2FlameForm hE,Q 12s
    c2RingForm tE 12s`,
  Mika: `inSoulwind status:soulwind >active
    a1DetectorStacks status:soulwind & tag:detector-stacks >active
    c6Crit status:soulwind >active`,
  Mitya: `skillDetonation atE field:beacons 2s ~skill
    a1Beacons field:beacons & cond:core:=1
    a4Stacks field:a4Stacks
    a0StellarRadianceSc polestar
    c1Core cond:core:>=1 >active
    c2CoreField cond:core:>=1 & polestar
    c2CoreType steady=cond:core:=1 | overloaded=cond:core:=2 >active`,
  Mona: `Omen status:mona-omen
    lockHomework quest
    lockStacks field:astralGlowStacks
    ProphecyOfSubmersion status:mona-c1,status:mona-omen
    lockC2Charged hit:C 12s
    RhetoricsOfCalamitas field:c6Stacks ~charged`,
  Mualani: 'a4Stacks team.nsburst 20s x3 ~burst',
  Nahida: `c2Bloom status:nahida-e
    c2QSA status:nahida-c2
    c4Count 1=status:nahida-e
    partyInBurst status:nahida-q
    condA1ActiveInBurst status:nahida-a1 >active`,
  Navia: `a1AfterSkill named:rosula 4s
    skillCharges attaken field:shrapnel ~skill | atE field:shrapnel 3s ~skill
    shotsHit 11=attaken field:shrapnel:>=3 ~skill | 9=attaken field:shrapnel:>=2 ~skill | 7=attaken field:shrapnel:>=1 ~skill | 5=E 3s ~skill
    c4AfterBurstHit hit:Q 8s`,
  Nefer: `burstVeilsAbsorbed atQ cond:veil 3s ~burst
    a1VeilStacks cond:veil
    c4ShadowDance status:nefer-shadow-dance 4.5s`,
  Neuvillette: `a1Stacks kinds:hydro + cons:>=1
    a4Hp hp: over30`,
  Nicole: `skillGraceActive active:grace-of-kenosis >active
    a1GuidanceActive active:guidance-of-theosis >active
    a4NicoleGuidance own:guidance-of-theosis
    lockHomework quest
    c4Pathfinder active:nicole-c4 >active`,
  Nilou: `c4AfterPirHit status:nilou-c4
    a1AfterSkill status:nilou-a1
    a1AfterHit status:nilou-a1-em
    c2Hydro status:nilou-c2-hydro
    c2Dendro status:nilou-c2-dendro`,
  Ningguang: `Ascension4 E 10s & D 10s >active
    Constellation4 ask:position`,
  Noelle: 'SweepingTime status:noelle-burst',
  Odette: `burst Q 20s
    a1TeamSplendor field:a1StacksOthers
    a0StellarRadiance ${radiance('sc')}
    c2NearOpponent status:odette-dance-double`,
  Ororon: `c1AfterSkillHit hit:E 12s
    c2Supersense Q 9s
    c2BurstHitStack 1=hit:Q 9s
    c6Stacks 1=status:ororon-c6 >active`,
  Prune: `a4Rally active:prune-tolling-rally >active
    lockHomework quest
    lockRallyReaction swirl=active:prune-hex-team-buff + own:prune-hex-self-buff & team.react:stellarswirl 5s >anemo | nonSwirl=own:prune-hex-self-buff >own
    c2Stack status:prune-burst every2s x6
    c6RallyReaction status:prune-c6-active-buff >active`,
  Qiqi: `QiqiA1 status:qiqi-a1 >active
    lockRevelation quest
    lockStellarRadianceSc ${radiance('on')}
    QiqiLk status:qiqi-e
    QiqiC2 aura:cryo+frozen
    QiqiC6 status:qiqi-c6 >active`,
  RaidenShogun: `skillEye status:raiden-e
    skillEyeTeam status:raiden-e & maincost
    burstResolve status:raidenburst & field:stacksConsumed ~burst
    InBurst status:raidenburst
    c4 status:raiden-c4`,
  Razor: `ElectroSigil field:sigils
    TheWolfWithin status:razor-q
    A4 ask:energy
    lockHomework quest
    C1 particle 8s
    C2 ask:enemyHp
    C4 tE 7s
    lockC6Sigil hE,Q 15s`,
  Rosaria: `DilucC6 status:rosaria-c6
    RosariaA1 status:rosaria-a1
    RosariaA4 Q 10s >others
    RosariaC1 hit:N+C+E+Q 4s`,
  Sandrone: `a1Decoding atE field:decode:>=501 2s ~skill
    a1Tactics field:a1RefinedTactics ~burst
    a0StellarRadianceSc ${radiance('on')}
    c1Decoding field:currFagio:=1
    c2Stacks field:c2stacks ~charged`,
  SangonomiyaKokomi: `burst status:kokomiburst
    c6 status:kokomi-c6
    c2 ask:hp`,
  Sayu: `skillAbsorption absorb:E
    c2SkillStack ask:amount`,
  Sethos: `a4Sandshade status:sethos-a4
    c2Stacks status:sethos-c2-burst + status:sethos-c2-consuming + status:sethos-c2-regaining
    c4Strike ask:enemies`,
  Shenhe: `quill status:shenhe-quill
    asc4 status:shenhe-a4-press
    asc4Hold status:shenhe-a4-hold
    c4 atE field:c4count 2s ~skill
    burst status:shenheburst
    asc1 status:shenhe-a1 >active`,
  ShikanoinHeizou: `declensionStacks atE cond:declension 2s ~skill
    skillHit hit:E 10s >others
    takeField in 5s`,
  Sigewinne: `skillTier 2=hE 12s ~skill
    a1BedRest status:sigewinne-a1
    a1Conva status:sigewinne-convalescence >others
    c6AfterHeal heal 15s
    a4TeamBond ask:amount
    c2AfterHit hit:E+Q 8s`,
  Skirk: `burstSerpentOver atQ cond:serpents_subtlety over50 3s ~burst
    burstVoidAbsorb status:skirk-burst-extinction + status:skirk-burst-extinction & field:burstVoids nth
    a4DeathStacks cond:a4_stacks
    c2AfterBurst status:skirk-c2`,
  Sucrose: `absorption absorb:Q
    swirlhydro react:swirl-hydro 8s >hydro
    swirlpyro react:swirl-pyro 8s >pyro
    swirlcryo react:swirl-cryo,react:stellarswirl 8s >cryo
    swirlelectro react:swirl-electro 8s >electro
    skillHit hit:E+Q 8s >others
    lockHomework quest
    lockAfterSkill E 15s
    lockAfterBurst Q 20s`,
  Thoma: `p1BarrierStacks status:thoma-a1 & field:a1Stack >active
    c6AfterBarrier status:thoma-c6`,
  Tighnari: `p1AfterWreath status:tighnari-a1
    c2EnemyField status:tighnari-c2
    c4 react=Q 8s & react:burning,react:bloom,react:quicken,react:spread,react:lunarbloom 8s | after=Q 8s`,
  Valeriy: `chargedOffensive field:directiveStacks:>=1 >active
    a4Momentum field:directiveMomentum >active
    a0StellarRadianceSc polestar
    c2Skill E 18s
    c6Hit hit:C+Q 7s`,
  Varesa: `a1Rainbow status:rainbow-crash ~plunging
    a4NsBurst team.nsburst 12s x2
    c4Diligent Q 15s ~plunging
    c4FpApex status:apex-drive,cond:nightsoul.state ~burst+plunging`,
  Varka: `a4Stacks field:a4Stacks
    lockHomework quest
    c4Swirlhydro react:swirl-hydro 10s
    c4Swirlpyro react:swirl-pyro 10s
    c4Swirlcryo react:swirl-cryo,react:stellarswirl 10s
    c4Swirlelectro react:swirl-electro 10s`,
  Venti: `c2 hit=hit:E 10s
    burstAbsorption absorb:Q
    c6 hit:Q 10s
    lockHomework quest
    lockBurstSwirl Q 8s & team.react:swirl,team.react:stellarswirl 4s >active
    c4 particle 10s
    lockC4SkillBurst E,Q 10s`,
  Vesna: `skillArmed status:vesna-skill
    a1Stacks cond:disciplinary-action
    a0StellarRadiance team.react:stellarswirl 8s`,
  Vodyanitsa: `skillHit hit:E 6s
    skillSong status:vodyanitsa-skill
    a1Vortex status:vodyanitsa-a1
    a4LeadVocal cond:lead-vocal:>=1
    a4Chorus cond:chorus:>=1
    c1Heal status:vodyanitsa-c1
    c2State vortex=status:vodyanitsa-c2 & team.react:stellarswirl 8s | voice=status:vodyanitsa-c2
    c4State above3=field:c4Stacks:>=3 | above2=field:c4Stacks:>=2 | above1=field:c4Stacks:>=1`,
  Wanderer: `afterSkill status:windfavored-state
    skillPyroContact status:wanderer-a1-pyro
    skillCryoContact status:wanderer-a1-cryo
    c2Points ask:amount`,
  Wriothesley: `a4EdictStacks field:a4Stack
    lockRevelation quest
    lockStellarRadianceSc polestar
    c1Luster hit:C,named:luster 5s ~stellarconduct
    c15Hit named:normal-5-enhanced 5s ~stellarconduct`,
  Xiangling: `afterChili ask:position
    afterGuobaHit hit:E 6s
    afterPyronado status:xianglingburst`,
  Xianyun: `c2AfterSkill E 15s
    c6SkyladderUses E 3s x3 ~plunging
    a4HasStacks cond:adeptal-assistance:>=1 >active
    a1Stacks 1=status:xianyun-a1-buff >active`,
  Xiao: `a4SkillStack E 7s x3
    inBurst status:xiaoburst
    a1BurstStack status:xiaoburst every3s x4 zero
    offField offfield
    c4BelowHP ask:hp`,
  Xilonen: `sourceActive status:xilonen-samplers-activated
    nsBlessing cond:nightsoul.state ~geo
    nsBurst team.nsburst 15s
    c4Blooming status:xilonen-c4
    c6Imperishable status:xilonen-c6`,
  Xingqiu: `skill status:xingqiu-orbital >active
    burst status:xingqiuburst
    c2 hit:Q 4s`,
  Xinyan: `c6Charged C 2s ~charged
    p2Shield E 12s & shielded >active
    c4Burst hit:E 12s
    c1Crit hit 5s`,
  YaeMiko: `c4 hit:E 5s
    lockRevelation quest
    lockStellarRadianceSc polestar
    c1 react:superconduct,react:stellarconduct,hit:stellarconduct 10s
    c2 E 17s x3 nth`,
  Yanfei: `p1Seals atC field:sealCount 6s
    afterBurst status:yanfei-q
    c2EnemyHp ask:enemyHp`,
  Yaoyao: `adeptalLegacy Q 5s
    c1Explode status:yaoyao-c1 >active
    c4AfterSkillBurst E,Q 8s`,
  Yelan: `c4Stacks 1=hit:E 25s
    a4Stacks status:yelan-a4 every1s x14 zero >active`,
  Yoimiya: `skill status:yoimiyaskill
    a1 field:a1Stacks
    c1 ask:defeat
    burst Q 15s >others
    c2 hit:any.pyro 6s`,
  YumemizukiMizuki: `skillDream status:dreamdrifter-state
    a4Phec status:mizuki-a4
    lockRevelation quest
    lockStellarRadiance team.react:stellarswirl 8s
    c1Awaiting status:dreamdrifter-state`,
  YunJin: `skill status:yunjin-q
    c4 status:yunjin-q & react:crystallize,react:lunarcrystallize 12s`,
  Zhongli: `skill cond:shielded >active
    p1 ask:damage`,
  Zibai: `a1Moonfall status:zibai-a1
    c1FirstStride ask:part
    c2ShiftMode status:zibai-skill
    c4Splendor status:zibai-c4
    c6Point atE cond:radiance over70 3s`,
  Traveler: traveler,
  TravelerAnemo: `skillAbsorption absorb:E
    anemoBurstAbsorption absorb:Q
    anemoC6Hit hit:Q 10s`,
  TravelerGeo: `geoC1BurstArea Q 15s >active
    lockedPassiveHit hit 15s`,
  TravelerElectro: `electroSkillAmulet E 6s >active
    electroC2Thunder hit:Q 8s`,
  TravelerDendro: `a1Stacks Q 12s every1s x10 >active
    c6BurstEffect Q 12s >active
    c6BurstEle electro=Q 12s & team.hit:any.electro 3s | hydro=Q 12s & team.hit:any.hydro 3s | pyro=Q 12s & team.hit:any.pyro 3s`,
  TravelerHydro: `suffusion hE 2s ~skill
    a4HpConsumedPercent ask:amount
    lockedPassiveHp ask:hp`,
  TravelerPyro: `c1SkillActive E 12s >active
    c1Ns E 12s
    c4AfterBurst Q 9s
    c6InNs E 12s`,
  TravelerCryo: `burstFrostglow atQ field:frostglowStacks 5s ~burst
    a1ScStar status:travelercryo-e
    a0StellarRadiance ${radiance('sc')}
    c2Crystal status:travelercryo-c2 >active
    c2ActiveStellar status:travelercryo-upgrade-c2 >active`,
}
