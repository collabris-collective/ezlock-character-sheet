// Supplied beast table plus existing higher-CR forms.
const wildShapeBeasts = [
  {"name": "Almiraj", "cr": 0.0, "swim": false, "fly": false, "stats": [13, 3, "50"], "notes": "Small beast, unaligned · STR 2 · DEX 16 · CON 10\nINT 2 · WIS 14 · CHA 10 · HP dice 1d6 · 10 XP\nSkills: Perception +4, Stealth +5. Darkvision 30 ft., passive Perception 14. Languages: none.\nFamiliar: With the DM’s permission, Find Familiar can summon an almiraj. Keen Senses: Advantage on Perception checks that rely on hearing or sight.\nHorn: Melee weapon attack, +5 to hit, reach 5 ft., one target. Hit: 1d4 + 3 piercing damage."},
  {"name": "Baboon", "cr": 0.0, "swim": false, "fly": false, "stats": [12, 3, "30, climb 30"], "notes": "Small beast, unaligned · STR 8 · DEX 14 · CON 11\nINT 4 · WIS 12 · CHA 6 · HP dice 1d6 · 10 XP\nPassive Perception 11. Languages: none.\nPack Tactics: Advantage on attacks against a creature when a non-incapacitated ally is within 5 ft. of it.\nBite: Melee weapon attack, +1 to hit, reach 5 ft., one target. Hit: 1d4 − 1 piercing damage."},
  {"name": "Badger", "cr": 0.0, "swim": false, "fly": false, "stats": [10, 3, "20, burrow 5"], "notes": "Tiny beast, unaligned · STR 4 · DEX 11 · CON 12\nINT 2 · WIS 12 · CHA 5 · HP dice 1d4 + 1 · 10 XP\nDarkvision 30 ft., passive Perception 11. Languages: none.\nKeen Smell: Advantage on Wisdom (Perception) checks that rely on smell.\nBite: Melee weapon attack, +2 to hit, reach 5 ft., one target. Hit: 1 piercing damage."},
  {"name": "Bat", "cr": 0.0, "swim": false, "fly": true, "stats": [12, 1, "5, fly 30"], "notes": "Tiny · STR 2 · DEX 15 · CON 8\nBlindsight (60 ft.), Echolocation, Keen Hearing"},
  {"name": "Cat", "cr": 0.0, "swim": false, "fly": false, "stats": [12, 2, "40, climb 30"], "notes": "Tiny · STR 3 · DEX 15 · CON 10\nClimb (30 ft.), Keen Smell"},
  {"name": "Crab", "cr": 0.0, "swim": true, "fly": false, "stats": [11, 2, "20, swim 20"], "notes": "Tiny · STR 2 · DEX 11 · CON 10\nBlindsight (30 ft.), Amphibious"},
  {"name": "Cranium Rat", "cr": 0.0, "swim": false, "fly": false, "stats": [12, 2, "30"], "notes": "Tiny · STR 2 · DEX 14 · CON 10\nDarkvision (30 ft.), Telepathy (30 ft.), Illumination, Telepathic Shroud"},
  {"name": "Deer", "cr": 0.0, "swim": false, "fly": false, "stats": [13, 4, "50"], "notes": "Medium · STR 11 · DEX 16 · CON 11"},
  {"name": "Eagle", "cr": 0.0, "swim": false, "fly": true, "stats": [12, 3, "10, fly 60"], "notes": "Small · STR 6 · DEX 15 · CON 10\nKeen Sight"},
  {"name": "Fish", "cr": 0.0, "swim": true, "fly": false, "stats": [13, 1, "0, swim 40"], "notes": "Tiny · STR 2 · DEX 16 · CON 9\nWater Breathing"},
  {"name": "Flying Monkey", "cr": 0.0, "swim": false, "fly": true, "stats": [12, 3, "30, fly 30, climb 20"], "notes": "Small · STR 8 · DEX 14 · CON 11\nClimb (20 ft.), Pack Tactics"},
  {"name": "Frog", "cr": 0.0, "swim": true, "fly": false, "stats": [11, 1, "20, swim 20"], "notes": "Tiny · STR 1 · DEX 13 · CON 8\nDarkvision (30 ft.), Amphibious, Standing Leap"},
  {"name": "Giant Fire Beetle", "cr": 0.0, "swim": false, "fly": false, "stats": [13, 4, "30"], "notes": "Small · STR 8 · DEX 10 · CON 12\nBlindsight (30 ft.), Illumination"},
  {"name": "Goat", "cr": 0.0, "swim": false, "fly": false, "stats": [10, 4, "40"], "notes": "Medium · STR 12 · DEX 10 · CON 11\nCharge, Sure-Footed"},
  {"name": "Hawk", "cr": 0.0, "swim": false, "fly": true, "stats": [13, 1, "10, fly 60"], "notes": "Tiny · STR 5 · DEX 16 · CON 8\nKeen Sight"},
  {"name": "Hyena", "cr": 0.0, "swim": false, "fly": false, "stats": [11, 5, "50"], "notes": "Medium · STR 11 · DEX 13 · CON 12\nPack Tactics"},
  {"name": "Jackal", "cr": 0.0, "swim": false, "fly": false, "stats": [12, 3, "40"], "notes": "Small · STR 8 · DEX 15 · CON 11\nKeen Hearing and Smell, Pack Tactics"},
  {"name": "Lizard", "cr": 0.0, "swim": false, "fly": false, "stats": [10, 2, "20, climb 20"], "notes": "Tiny · STR 2 · DEX 11 · CON 10\nClimb (20 ft.), Darkvision (30 ft.)"},
  {"name": "Octopus", "cr": 0.0, "swim": true, "fly": false, "stats": [12, 3, "5, swim 30"], "notes": "Small · STR 4 · DEX 15 · CON 11\nDarkvision (30 ft.), Hold Breath, Underwater Camouflage, Water Breathing"},
  {"name": "Owl", "cr": 0.0, "swim": false, "fly": true, "stats": [11, 1, "5, fly 60"], "notes": "Tiny · STR 3 · DEX 13 · CON 8\nDarkvision (120 ft.), Flyby, Keen Hearing and Sight"},
  {"name": "Pig", "cr": 0.0, "swim": false, "fly": false, "stats": [10, 5, "30"], "notes": "Medium · STR 13 · DEX 11 · CON 12"},
  {"name": "Quipper", "cr": 0.0, "swim": true, "fly": false, "stats": [13, 1, "0, swim 40"], "notes": "Tiny · STR 2 · DEX 16 · CON 9\nDarkvision (60 ft.), Blood Frenzy, Water Breathing"},
  {"name": "Rat", "cr": 0.0, "swim": false, "fly": false, "stats": [10, 1, "20"], "notes": "Tiny · STR 2 · DEX 11 · CON 9\nDarkvision (30 ft.), Keen Smell"},
  {"name": "Raven", "cr": 0.0, "swim": false, "fly": true, "stats": [12, 1, "10, fly 50"], "notes": "Tiny · STR 2 · DEX 14 · CON 8\nMimicry"},
  {"name": "Scorpion", "cr": 0.0, "swim": false, "fly": false, "stats": [11, 1, "10"], "notes": "Tiny · STR 2 · DEX 11 · CON 8\nBlindsight (10 ft.)"},
  {"name": "Sea Horse", "cr": 0.0, "swim": true, "fly": false, "stats": [11, 1, "0, swim 20"], "notes": "Tiny · STR 1 · DEX 12 · CON 8\nWater Breathing"},
  {"name": "Sheep", "cr": 0.0, "swim": false, "fly": false, "stats": [10, 3, "30"], "notes": "Small · STR 12 · DEX 10 · CON 11\nSure-Footed"},
  {"name": "Spider", "cr": 0.0, "swim": false, "fly": false, "stats": [12, 1, "20, climb 20"], "notes": "Tiny · STR 2 · DEX 14 · CON 8\nClimb (20 ft.), Darkvision (30 ft.), Spider Climb, Web Sense, Web Walker"},
  {"name": "Vulture", "cr": 0.0, "swim": false, "fly": true, "stats": [10, 5, "10, fly 50"], "notes": "Medium · STR 7 · DEX 10 · CON 13\nKeen Sight and Smell, Pack Tactics"},
  {"name": "Weasel", "cr": 0.0, "swim": false, "fly": false, "stats": [13, 1, "30"], "notes": "Tiny · STR 3 · DEX 16 · CON 8\nKeen Hearing and Smell"},
  {"name": "Blood Hawk", "cr": 0.125, "swim": false, "fly": true, "stats": [12, 7, "10, fly 60"], "notes": "Small · STR 6 · DEX 14 · CON 10\nKeen Sight, Pack Tactics"},
  {"name": "Camel", "cr": 0.125, "swim": false, "fly": false, "stats": [9, 15, "50"], "notes": "Large · STR 16 · DEX 8 · CON 14"},
  {"name": "Dolphin", "cr": 0.125, "swim": true, "fly": false, "stats": [12, 11, "0, swim 60"], "notes": "Medium · STR 14 · DEX 13 · CON 13\nBlindsight (60 ft.), Charge, Hold Breath"},
  {"name": "Flying Snake", "cr": 0.125, "swim": true, "fly": true, "stats": [14, 5, "30, swim 30, fly 60"], "notes": "Tiny · STR 4 · DEX 18 · CON 11\nBlindsight (10 ft.), Flyby"},
  {"name": "Giant Crab", "cr": 0.125, "swim": true, "fly": false, "stats": [15, 13, "30, swim 30"], "notes": "Medium · STR 13 · DEX 15 · CON 11\nBlindsight (30 ft.), Amphibious"},
  {"name": "Giant Rat", "cr": 0.125, "swim": false, "fly": false, "stats": [12, 7, "30"], "notes": "Small · STR 7 · DEX 15 · CON 11\nDarkvision (60 ft.), Keen Smell, Pack Tactics"},
  {"name": "Giant Weasel", "cr": 0.125, "swim": false, "fly": false, "stats": [13, 9, "40"], "notes": "Medium · STR 11 · DEX 16 · CON 10\nDarkvision (60 ft.), Keen Hearing and Smell"},
  {"name": "Mastiff", "cr": 0.125, "swim": false, "fly": false, "stats": [12, 5, "40"], "notes": "Medium · STR 13 · DEX 14 · CON 12\nKeen Hearing and Smell"},
  {"name": "Mule", "cr": 0.125, "swim": false, "fly": false, "stats": [10, 11, "40"], "notes": "Medium · STR 14 · DEX 10 · CON 13\nBeast of Burden, Sure-Footed"},
  {"name": "Poisonous Snake", "cr": 0.125, "swim": true, "fly": false, "stats": [13, 2, "30, swim 30"], "notes": "Tiny · STR 2 · DEX 16 · CON 11\nBlindsight (10 ft.)"},
  {"name": "Pony", "cr": 0.125, "swim": false, "fly": false, "stats": [10, 11, "40"], "notes": "Medium · STR 15 · DEX 10 · CON 13"},
  {"name": "Stirge", "cr": 0.125, "swim": false, "fly": true, "stats": [14, 2, "10, fly 40"], "notes": "Tiny · STR 4 · DEX 16 · CON 11\nDarkvision (60 ft.)"},
  {"name": "Axe Beak", "cr": 0.25, "swim": false, "fly": false, "stats": [11, 19, "50"], "notes": "Large · STR 14 · DEX 12 · CON 12"},
  {"name": "Boar", "cr": 0.25, "swim": false, "fly": false, "stats": [11, 11, "40"], "notes": "Medium · STR 13 · DEX 11 · CON 12\nCharge, Relentless"},
  {"name": "Constrictor Snake", "cr": 0.25, "swim": true, "fly": false, "stats": [12, 13, "30, swim 30"], "notes": "Large · STR 15 · DEX 14 · CON 12\nBlindsight (10 ft.)"},
  {"name": "Cow", "cr": 0.25, "swim": false, "fly": false, "stats": [10, 15, "30"], "notes": "Large · STR 18 · DEX 10 · CON 14\nCharge"},
  {"name": "Deep Rothé", "cr": 0.25, "swim": false, "fly": false, "stats": [10, 13, "30"], "notes": "Medium · STR 18 · DEX 10 · CON 14\nDarkvision (60 ft.), Charge, Innate Spellcasting"},
  {"name": "Dimetrodon", "cr": 0.25, "swim": true, "fly": false, "stats": [12, 19, "30, swim 20"], "notes": "Medium · STR 14 · DEX 10 · CON 15"},
  {"name": "Draft Horse", "cr": 0.25, "swim": false, "fly": false, "stats": [10, 19, "40"], "notes": "Large · STR 18 · DEX 10 · CON 12"},
  {"name": "Elk", "cr": 0.25, "swim": false, "fly": false, "stats": [10, 13, "50"], "notes": "Large · STR 16 · DEX 10 · CON 12\nCharge"},
  {"name": "Fastieth", "cr": 0.25, "swim": false, "fly": false, "stats": [14, 9, "50"], "notes": "Medium · STR 12 · DEX 18 · CON 10\nQuickness"},
  {"name": "Giant Badger", "cr": 0.25, "swim": false, "fly": false, "stats": [10, 13, "30, burrow 10"], "notes": "Medium · STR 13 · DEX 10 · CON 15\nBurrow (10 ft.), Darkvision (30 ft.), Keen Smell"},
  {"name": "Giant Bat", "cr": 0.25, "swim": false, "fly": true, "stats": [13, 22, "10, fly 60"], "notes": "Large · STR 15 · DEX 16 · CON 11\nBlindsight (60 ft.), Echolocation, Keen Hearing"},
  {"name": "Giant Centipede", "cr": 0.25, "swim": false, "fly": false, "stats": [13, 4, "30, climb 30"], "notes": "Small · STR 5 · DEX 14 · CON 12\nClimb (30 ft.), Blindsight (30 ft.)"},
  {"name": "Giant Frog", "cr": 0.25, "swim": true, "fly": false, "stats": [11, 18, "30, swim 30"], "notes": "Medium · STR 12 · DEX 13 · CON 11\nDarkvision (30 ft.), Amphibious, Standing Leap"},
  {"name": "Giant Lizard", "cr": 0.25, "swim": false, "fly": false, "stats": [12, 19, "30, climb 30"], "notes": "Large · STR 15 · DEX 12 · CON 13\nClimb (30 ft.), Darkvision (30 ft.)"},
  {"name": "Giant Owl", "cr": 0.25, "swim": false, "fly": true, "stats": [12, 19, "5, fly 60"], "notes": "Large · STR 13 · DEX 15 · CON 12\nDarkvision (120 ft.), Flyby, Keen Hearing and Sight"},
  {"name": "Giant Poisonous Snake", "cr": 0.25, "swim": true, "fly": false, "stats": [14, 11, "30, swim 30"], "notes": "Medium · STR 10 · DEX 18 · CON 13\nBlindsight (10 ft.)"},
  {"name": "Giant Riding Lizard", "cr": 0.25, "swim": false, "fly": false, "stats": [12, 19, "30, climb 30"], "notes": "Large · STR 15 · DEX 12 · CON 13\nClimb (30 ft.), Darkvision (30 ft.), Spider Climb"},
  {"name": "Giant Snail", "cr": 0.25, "swim": false, "fly": false, "stats": [11, 22, "10, climb 10"], "notes": "Large · STR 15 · DEX 3 · CON 11\nClimb (10 ft.), Darkvision (60 ft.), Salt Osmosis"},
  {"name": "Giant Wolf Spider", "cr": 0.25, "swim": false, "fly": false, "stats": [13, 11, "40, climb 40"], "notes": "Medium · STR 12 · DEX 16 · CON 13\nClimb (40 ft.), Blindsight (10 ft.), Darkvision (60 ft.), Spider Climb, Web Sense, Web Walker"},
  {"name": "Hadrosaurus", "cr": 0.25, "swim": false, "fly": false, "stats": [11, 19, "40"], "notes": "Large · STR 15 · DEX 10 · CON 13"},
  {"name": "Ox", "cr": 0.25, "swim": false, "fly": false, "stats": [10, 15, "30"], "notes": "Large · STR 18 · DEX 10 · CON 14\nBeast of Burden, Charge"},
  {"name": "Panther", "cr": 0.25, "swim": false, "fly": false, "stats": [12, 13, "50, climb 40"], "notes": "Medium · STR 14 · DEX 15 · CON 10\nClimb (40 ft.), Keen Smell, Pounce"},
  {"name": "Pteranodon", "cr": 0.25, "swim": false, "fly": true, "stats": [13, 13, "10, fly 60"], "notes": "Medium · STR 12 · DEX 15 · CON 10\nFlyby"},
  {"name": "Riding Horse", "cr": 0.25, "swim": false, "fly": false, "stats": [10, 13, "60"], "notes": "Large · STR 16 · DEX 10 · CON 12"},
  {"name": "Rothé", "cr": 0.25, "swim": false, "fly": false, "stats": [10, 15, "30"], "notes": "Large · STR 18 · DEX 10 · CON 14\nDarkvision (30 ft.), Charge"},
  {"name": "Stench Kow", "cr": 0.25, "swim": false, "fly": false, "stats": [10, 15, "30"], "notes": "Large · STR 18 · DEX 10 · CON 14\nDarkvision (60 ft.), Charge, Stench"},
  {"name": "Velociraptor", "cr": 0.25, "swim": false, "fly": false, "stats": [13, 10, "30"], "notes": "Tiny · STR 6 · DEX 14 · CON 13\nPack Tactics, Multiattack"},
  {"name": "Wolf", "cr": 0.25, "swim": false, "fly": false, "stats": [13, 11, "40"], "notes": "Medium · STR 12 · DEX 15 · CON 12\nKeen Hearing and Smell, Pack Tactics"},
  {"name": "Ape", "cr": 0.5, "swim": false, "fly": false, "stats": [12, 19, "30, climb 30"], "notes": "Medium · STR 16 · DEX 14 · CON 14\nClimb (30 ft.), Multiattack"},
  {"name": "Black Bear", "cr": 0.5, "swim": false, "fly": false, "stats": [11, 19, "40, climb 30"], "notes": "Medium · STR 15 · DEX 10 · CON 14\nClimb (30 ft.), Keen Smell, Multiattack"},
  {"name": "Crocodile", "cr": 0.5, "swim": true, "fly": false, "stats": [12, 19, "20, swim 30"], "notes": "Large · STR 15 · DEX 10 · CON 13\nHold Breath"},
  {"name": "Frilled Deathspitter", "cr": 0.5, "swim": false, "fly": false, "stats": [13, 18, "40"], "notes": "Small · STR 12 · DEX 16 · CON 13\nMultiattack"},
  {"name": "Giant Dragonfly", "cr": 0.5, "swim": false, "fly": true, "stats": [16, 22, "10, fly 60"], "notes": "Large · STR 15 · DEX 18 · CON 11\nDrone"},
  {"name": "Giant Goat", "cr": 0.5, "swim": false, "fly": false, "stats": [11, 19, "40"], "notes": "Large · STR 17 · DEX 11 · CON 12\nCharge, Sure-Footed"},
  {"name": "Giant Sea Eel", "cr": 0.5, "swim": true, "fly": false, "stats": [14, 19, "0, swim 40"], "notes": "Large · STR 11 · DEX 14 · CON 12\nDarkvision (60 ft.), Water Breathing"},
  {"name": "Giant Sea Horse", "cr": 0.5, "swim": true, "fly": false, "stats": [13, 16, "0, swim 40"], "notes": "Large · STR 12 · DEX 15 · CON 11\nCharge, Water Breathing"},
  {"name": "Giant Wasp", "cr": 0.5, "swim": false, "fly": true, "stats": [12, 13, "10, fly 50"], "notes": "Medium · STR 10 · DEX 14 · CON 10"},
  {"name": "Gremlin", "cr": 0.5, "swim": false, "fly": false, "stats": [11, 27, "40, climb 30"], "notes": "Small · STR 12 · DEX 13 · CON 13\nClimb (30 ft.), Darkvision (60 ft.), Aether Scent"},
  {"name": "Jaculi", "cr": 0.5, "swim": false, "fly": false, "stats": [14, 16, "30, climb 20"], "notes": "Large · STR 15 · DEX 14 · CON 11\nClimb (20 ft.), Blindsight (30 ft.), Camouflage, Keen Smell"},
  {"name": "Reef Shark", "cr": 0.5, "swim": true, "fly": false, "stats": [12, 22, "0, swim 40"], "notes": "Medium · STR 14 · DEX 13 · CON 13\nBlindsight (30 ft.), Pack Tactics, Water Breathing"},
  {"name": "Warhorse", "cr": 0.5, "swim": false, "fly": false, "stats": [11, 19, "60"], "notes": "Large · STR 18 · DEX 12 · CON 13\nTrampling Charge"},
  {"name": "Brown Bear", "cr": 1.0, "swim": false, "fly": false, "stats": [11, 34, "40, climb 30"], "notes": "Large · STR 19 · DEX 10 · CON 16\nClimb (30 ft.), Keen Smell, Multiattack"},
  {"name": "Clawfoot", "cr": 1.0, "swim": false, "fly": false, "stats": [13, 19, "40"], "notes": "Medium · STR 12 · DEX 16 · CON 14\nPack Tactics, Pounce, Multiattack"},
  {"name": "Deinonychus", "cr": 1.0, "swim": false, "fly": false, "stats": [13, 26, "40"], "notes": "Medium · STR 15 · DEX 15 · CON 14\nPounce, Multiattack"},
  {"name": "Dire Wolf", "cr": 1.0, "swim": false, "fly": false, "stats": [14, 37, "50"], "notes": "Large · STR 17 · DEX 15 · CON 15\nKeen Hearing and Smell, Pack Tactics"},
  {"name": "Giant Eagle", "cr": 1.0, "swim": false, "fly": true, "stats": [13, 26, "10, fly 80"], "notes": "Large · STR 16 · DEX 17 · CON 13\nKeen Sight, Multiattack"},
  {"name": "Giant Flying Spider", "cr": 1.0, "swim": false, "fly": true, "stats": [14, 26, "30, fly 40, climb 30"], "notes": "Large · STR 14 · DEX 16 · CON 12\nClimb (30 ft.) Blindsight (10 ft.), Darkvision (60 ft.), Spider Climb, Web Sense, Web Walker"},
  {"name": "Giant Hyena", "cr": 1.0, "swim": false, "fly": false, "stats": [12, 45, "50"], "notes": "Large · STR 16 · DEX 14 · CON 14\nRampage"},
  {"name": "Giant Octopus", "cr": 1.0, "swim": true, "fly": false, "stats": [11, 52, "10, swim 60"], "notes": "Large · STR 17 · DEX 13 · CON 13\nDarkvision (60 ft.), Hold Breath, Underwater Camouflage, Water Breathing"},
  {"name": "Giant Spider", "cr": 1.0, "swim": false, "fly": false, "stats": [14, 26, "30, climb 30"], "notes": "Large · STR 14 · DEX 16 · CON 12\nClimb (30 ft.), Blindsight (10 ft.), Darkvision (60 ft.), Spider Climb, Web Sense, Web Walker"},
  {"name": "Giant Toad", "cr": 1.0, "swim": true, "fly": false, "stats": [11, 39, "20, swim 40"], "notes": "Large · STR 15 · DEX 13 · CON 13\nDarkvision (30 ft.), Amphibious, Standing Leap"},
  {"name": "Giant Vulture", "cr": 1.0, "swim": false, "fly": true, "stats": [10, 22, "10, fly 60"], "notes": "Large · STR 15 · DEX 10 · CON 15\nKeen Sight and Smell, Pack Tactics, Multiattack"},
  {"name": "Lion", "cr": 1.0, "swim": false, "fly": false, "stats": [12, 26, "50"], "notes": "Large · STR 17 · DEX 15 · CON 13\nKeen Smell, Pack Tactics, Pounce, Running Leap"},
  {"name": "Moorbounder", "cr": 1.0, "swim": false, "fly": false, "stats": [13, 30, "70"], "notes": "Large · STR 18 · DEX 14 · CON 14\nStanding Leap"},
  {"name": "Tiger", "cr": 1.0, "swim": false, "fly": false, "stats": [12, 37, "40"], "notes": "Large · STR 17 · DEX 15 · CON 14\nDarkvision (60 ft.), Keen Smell, Pounce"},
  {"name": "Giant Constrictor Snake", "cr": 2.0, "swim": true, "fly": false, "stats": [12, 60, "30, swim 30"]},
  {"name": "Polar Bear", "cr": 2.0, "swim": true, "fly": false, "stats": [12, 42, "40, swim 30"]},
  {"name": "Rhinoceros", "cr": 2.0, "swim": false, "fly": false, "stats": [11, 45, "40"]},
  {"name": "Saber-Toothed Tiger", "cr": 2.0, "swim": false, "fly": false, "stats": [12, 52, "40"]},
  {"name": "Ankylosaurus", "cr": 3.0, "swim": false, "fly": false, "stats": [15, 68, "30"]},
  {"name": "Killer Whale", "cr": 3.0, "swim": true, "fly": false, "stats": [12, 90, "0, swim 60"]},
  {"name": "Elephant", "cr": 4.0, "swim": false, "fly": false, "stats": [12, 76, "40"]},
  {"name": "Giant Crocodile", "cr": 5.0, "swim": true, "fly": false, "stats": [14, 85, "30, swim 50"]},
  {"name": "Triceratops", "cr": 5.0, "swim": false, "fly": false, "stats": [13, 95, "50"]},
  {"name": "Mammoth", "cr": 6.0, "swim": false, "fly": false, "stats": [13, 126, "40"]}
];
const beastProficiencies = {
  Almiraj: {perception: 4, stealth: 5},
  Wolf: {perception: 3, stealth: 4}, Panther: {perception: 4, stealth: 6},
  'Giant Wolf Spider': {perception: 3, stealth: 7}, 'Dire Wolf': {perception: 3, stealth: 4},
  'Brown Bear': {perception: 3}, 'Black Bear': {perception: 3}, 'Polar Bear': {perception: 3},
  'Giant Eagle': {perception: 4}, Eagle: {perception: 4}, Hawk: {perception: 4},
  Owl: {perception: 3, stealth: 3}, 'Giant Owl': {perception: 5, stealth: 4},
  Cat: {perception: 3, stealth: 4}, Deer: {}, Mastiff: {perception: 3},
  Ape: {athletics: 5, perception: 3}, Weasel: {perception: 3, stealth: 5},
  'Giant Octopus': {perception: 4, stealth: 5}, Octopus: {perception: 2, stealth: 4},
  'Giant Spider': {stealth: 7}, Tiger: {perception: 3, stealth: 6},
  Lion: {perception: 3, stealth: 6}
};
const extendedBeastAbilities = {
  'Giant Constrictor Snake': [19,14,12], 'Polar Bear': [20,10,16], Rhinoceros: [21,8,15],
  'Saber-Toothed Tiger': [18,14,15], 'Killer Whale': [19,10,13], Ankylosaurus: [19,11,15],
  Elephant: [22,9,17], 'Giant Crocodile': [21,9,17], Triceratops: [22,9,17], Mammoth: [24,9,21]
};
function catalogWildShape(form) {
  const values = extendedBeastAbilities[form.name];
  return {...form, skills: beastProficiencies[form.name],
    ...(values ? {abilities: {STR: values[0], DEX: values[1], CON: values[2]}} : {})};
}

const wildShapeForm = byId('custom-wild-shape-form');
const wildShapeFormStatus = byId('wild-shape-form-status');
const customFormsList = byId('custom-wild-shape-list');
const challengeRatings = [0, 0.125, 0.25, 0.5, ...Array.from({length: 30}, (_, index) => index + 1)];
for (const cr of challengeRatings) wildShapeForm.elements.cr.add(new Option(wildShapeCR(cr), String(cr)));

function wildShapeEligible(form, rules) {
  return form.cr <= rules.cr && (!form.swim || rules.canSwim) && (!form.fly || rules.canFly);
}

function wildShapeFormLabel(form) {
  return [form.name, 'CR ' + wildShapeCR(form.cr), form.swim ? 'Swim' : '', form.fly ? 'Fly' : '']
    .filter(Boolean).join(' · ');
}

function wildShapeInfo(form) {
  const info = document.createElement('p');
  const stats = form.stats;
  const [ac, hp, speed] = stats ?? [];
  info.textContent = [wildShapeFormLabel(form), ac == null ? '' : 'AC ' + ac,
    hp == null ? '' : 'HP ' + hp, speed ? 'Speed (ft.): ' + speed : ''].filter(Boolean).join(' · ');
  return info;
}

function setActiveWildShape(form, {overflowDamage = 0, focusHeading = true} = {}) {
  const previous = sheet.fields;
  const rules = wildShapeRules(previous);
  if (form && (!rules || !wildShapeEligible(form, rules))) {
    wildShapeFormStatus.textContent = 'This form exceeds your Wild Shape limits.';
    return false;
  }
  const next = {...previous};
  let transfer;
  if (form) {
    if (Number.isFinite(rules.maximum)) {
      const available = availableSpellSlots(previous, 'wildShapeUses', rules.maximum);
      if (available < 1) {
        wildShapeFormStatus.textContent = 'No Wild Shape uses available.';
        return false;
      }
      next.wildShapeUses = String(available - 1);
      transfer = automaticSpendTransfer(previous, 'wild-shape', available, 1);
    }
    next.activeWildShape = wildShapeBeasts.includes(form) ? catalogWildShape(form) : form;
    next.wildShapeHp = String(form.stats?.[1] ?? '');
  } else {
    delete next.activeWildShape;
    delete next.wildShapeHp;
    if (overflowDamage > 0) {
      const hp = numericValue(previous.hp ?? '');
      next.hp = String(Math.max(0, Number.isFinite(hp) ? hp - overflowDamage : 0));
    }
  }
  if (typeof transfer === 'string') {
    wildShapeFormStatus.textContent = transfer;
    return false;
  }
  sheet.fields = next;
  if (!(transfer ? saveResourceSpend(previous, next, transfer) : save({requireCurrent: true}))) {
    sheet.fields = previous;
    wildShapeFormStatus.textContent = 'Could not save your Wild Shape.';
    return false;
  }
  wildShapeOptionsToggle.setAttribute('aria-expanded', 'false');
  document.dispatchEvent(new Event('wild-shape-change'));
  renderWildShapeForms();
  wildShapeFormStatus.textContent = form ? 'Wild Shaped into ' + form.name + '.' :
    overflowDamage > 0 ? 'Wild Shape ended. ' + overflowDamage + ' damage carried over.' : 'Wild Shape ended.';
  if (focusHeading) byId('wild-shape-forms-heading').focus();
  return true;
}

function appendShapeConfirmation(details, form) {
  const confirmation = document.createElement('div');
  const question = document.createElement('p');
  question.textContent = 'Wild Shape into ' + form.name + '?';
  const yes = document.createElement('button');
  yes.type = 'button';
  yes.textContent = 'Yes, Wild Shape';
  yes.addEventListener('click', () => setActiveWildShape(form));
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'quiet';
  cancel.textContent = 'Cancel';
  cancel.addEventListener('click', () => {
    details.open = false;
    details.querySelector('summary').focus();
  });
  confirmation.append(question, yes, ' ', cancel);
  details.append(confirmation);
}

function saveWildShapeForms(forms) {
  const previous = sheet.customWildShapes;
  sheet.customWildShapes = forms;
  if (save({requireCurrent: true})) {
    renderWildShapeForms();
    return true;
  }
  if (previous === undefined) delete sheet.customWildShapes;
  else sheet.customWildShapes = previous;
  wildShapeFormStatus.textContent = 'Could not save custom forms.';
  return false;
}

function activeFormBonuses(form) {
  const details = document.createElement('details');
  const title = document.createElement('summary');
  title.textContent = 'Edit beast proficiencies';
  details.append(title);
  const editor = document.createElement('form');
  for (const [key, labelText, placeholder] of [
    ['skills', 'Skill bonuses', 'Perception +3, Stealth +4'],
    ['saves', 'Saving throw bonuses', 'DEX +5, CON +3']
  ]) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.name = key;
    input.placeholder = placeholder;
    input.value = Object.entries(form[key] ?? {}).map(([name, bonus]) => name + ' ' + signedBonus(bonus)).join(', ');
    label.append(labelText, input);
    editor.append(label);
  }
  const button = document.createElement('button');
  button.textContent = 'Apply bonuses';
  editor.append(button);
  editor.addEventListener('submit', event => {
    event.preventDefault();
    const updated = {...form};
    for (const key of ['skills', 'saves']) {
      const value = editor.elements[key].value.trim();
      const bonuses = value ? value.split(',').map(entry => entry.trim().match(/^([a-z ]+?)\s+([+-]\d+)$/i)) : [];
      if (bonuses.some(match => !match || !Number.isSafeInteger(Number(match[2])) ||
          (key === 'saves' && !/^(STR|DEX|CON|INT|WIS|CHA)$/i.test(match[1])))) {
        wildShapeFormStatus.textContent = 'Enter bonuses like ' + editor.elements[key].placeholder + '.';
        return;
      }
      updated[key] = Object.fromEntries(bonuses.map(([, name, bonus]) =>
        [key === 'saves' ? name.toUpperCase() : name.toLowerCase(), Number(bonus)]));
    }
    const previous = sheet.fields;
    sheet.fields = {...previous, activeWildShape: updated};
    if (!save({requireCurrent: true})) {
      sheet.fields = previous;
      wildShapeFormStatus.textContent = 'Could not save beast proficiencies.';
      return;
    }
    document.dispatchEvent(new Event('wild-shape-change'));
    renderWildShapeForms();
    wildShapeFormStatus.textContent = 'Beast proficiencies updated.';
    byId('wild-shape-forms-heading').focus();
  });
  details.append(editor);
  return details;
}

function activeWildShapeNotes(form) {
  const notes = form.notes ?? '';
  if (form.custom || !wildShapeBeasts.some(beast => beast.name === form.name)) return notes;

  // Catalog summaries also serve the form picker, where the full stats are useful.
  return notes.split('\n')
    .filter(line => !/^INT \d|^(?:Horn|Bite): Melee weapon attack/i.test(line))
    .map(line => line
      .replace(/, unaligned(?= · STR)/i, '')
      .replace(/ · STR \d+ · DEX \d+ · CON \d+/, '')
      .replace(/^Skills: [^.]+\.\s*/i, '')
      .replace(/(?:^|\s+)Languages: none\.$/i, '')
      .replace(/(^|,\s*)(Climb|Burrow) \((\d+) ft\.\)(?:,\s*|$)/gi, (match, prefix, mode, feet) =>
        form.stats?.[2]?.toLowerCase().includes(mode.toLowerCase() + ' ' + feet)
          ? prefix && match.endsWith(', ') ? ', ' : ''
          : match))
    .filter(Boolean).join('\n');
}

const wildShapeTraitDescriptions = {
  'Aether Scent': 'The form can detect aether by scent. Check the beast’s stat block for the range and specifics.',
  Amphibious: 'The form can breathe air and water.',
  'Beast of Burden': 'The form counts as one size larger when determining its carrying capacity.',
  Blindsight: 'Within the listed range, the form perceives its surroundings without relying on sight.',
  'Blood Frenzy': 'The form has advantage on melee attack rolls against creatures missing any hit points.',
  Camouflage: 'The form has an advantage when hiding in its matching surroundings. Check the stat block for the specific environment.',
  Charge: 'Moving straight toward a target before hitting can trigger extra damage or another effect. Check the stat block for the required distance and effect.',
  Darkvision: 'Within the listed range, dim light looks bright and darkness looks dim. In darkness, the form sees only shades of gray.',
  Drone: 'The form produces a droning sound. Check its stat block for the effect and any saving throw.',
  Echolocation: 'The form loses its blindsight while deafened.',
  Flyby: 'Flying out of an enemy’s reach does not provoke an opportunity attack.',
  'Hold Breath': 'The form can hold its breath for the duration given in its stat block.',
  Illumination: 'The form sheds light. Check its stat block for the light radius and any controls.',
  'Innate Spellcasting': 'The creature’s stat block lists spells it can cast innately. Wild Shape’s spellcasting restrictions still apply.',
  'Keen Hearing': 'Advantage on Perception checks that rely on hearing.',
  'Keen Hearing and Sight': 'Advantage on Perception checks that rely on hearing or sight.',
  'Keen Hearing and Smell': 'Advantage on Perception checks that rely on hearing or smell.',
  'Keen Senses': 'Advantage on Perception checks that rely on the senses listed in the stat block.',
  'Keen Sight': 'Advantage on Perception checks that rely on sight.',
  'Keen Sight and Smell': 'Advantage on Perception checks that rely on sight or smell.',
  'Keen Smell': 'Advantage on Perception checks that rely on smell.',
  Mimicry: 'The form can imitate sounds it has heard. The stat block lists how a listener can recognize an imitation.',
  Multiattack: 'The form can make the combination of attacks listed in its stat block as one action.',
  'Pack Tactics': 'Advantage on attacks against a creature when a non-incapacitated ally is within 5 feet of that creature.',
  'Passive Perception': 'The listed score is the beast’s baseline awareness without an active check.',
  Pounce: 'Moving straight toward a target before hitting can knock it prone and may enable a follow-up attack. Check the stat block for the details.',
  Quickness: 'The form can take the Dodge action as a bonus action.',
  Rampage: 'After reducing a creature to 0 HP with a melee attack on its turn, the form can move up to half its speed and make a bite attack as a bonus action.',
  Relentless: 'When a hit within the stat block’s damage limit would reduce the form to 0 HP, it drops to 1 HP instead, subject to the trait’s recharge.',
  'Running Leap': 'A running start lets the form jump the distance listed in its stat block.',
  'Salt Osmosis': 'Contact with salt harms the form. Check the stat block for the damage and timing.',
  'Spider Climb': 'The form can climb difficult surfaces, including ceilings, without making an ability check.',
  'Standing Leap': 'The form can make its listed jumps without a running start.',
  Stench: 'Nearby creatures can be affected by the form’s odor. Check the stat block for range, save, and duration.',
  'Sure-Footed': 'Advantage on Strength and Dexterity saves against effects that would knock the form prone.',
  Telepathy: 'The creature can communicate mentally within the listed range, subject to its stat block’s limits.',
  'Telepathic Shroud': 'The form’s thoughts and location are protected from effects described in the stat block.',
  'Trampling Charge': 'A charge followed by a hit can knock a target prone and enable a follow-up hooves attack. Check the stat block for distance and save DC.',
  'Underwater Camouflage': 'Advantage on Stealth checks made to hide underwater.',
  'Water Breathing': 'The form can breathe underwater. Check the stat block for its ability to breathe air.',
  'Web Sense': 'While touching a web, the form knows the location of other creatures touching the same web.',
  'Web Walker': 'The form ignores movement restrictions caused by webbing.'
};

function renderActiveWildShapeNotes(container, notes) {
  const names = Object.keys(wildShapeTraitDescriptions).sort((left, right) => right.length - left.length);
  for (const line of notes.split('\n').filter(Boolean)) {
    const labeled = [...line.matchAll(/(?:^|\. )([A-Z][a-zA-Z -]+): /g)];
    const entries = labeled.length
      ? labeled.map((match, index) => [match[1],
          line.slice(match.index + match[0].length, labeled[index + 1]?.index ?? line.length).replace(/\.?$/, '.')])
      : line.split(/,\s*(?![^()]*\))/).map(text => {
          const name = names.find(candidate => new RegExp('^' + candidate + '(?:$|[ (0-9])', 'i').test(text));
          return [text, wildShapeTraitDescriptions[name]];
        });
    for (const [label, description] of entries) {
      const body = document.createElement('p');
      if (!description) {
        body.textContent = label;
        container.append(body);
        continue;
      }
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = label;
      body.textContent = description;
      details.append(summary, body);
      container.append(details);
    }
  }
}

const wildShapeOptionsToggle = byId('wild-shape-options-toggle');
const wildShapeOptions = byId('wild-shape-options');

wildShapeOptionsToggle.addEventListener('click', () => {
  wildShapeOptions.hidden = !wildShapeOptions.hidden;
  wildShapeOptionsToggle.setAttribute('aria-expanded', String(!wildShapeOptions.hidden));
});

function renderWildShapeForms() {
  const rules = wildShapeRules(sheet.fields);
  byId('wild-shape-forms').hidden = !rules;
  if (!rules) return;
  const active = sheet.fields.activeWildShape;
  wildShapeOptionsToggle.hidden = !active;
  wildShapeOptions.hidden = Boolean(active) && wildShapeOptionsToggle.getAttribute('aria-expanded') !== 'true';
  const pinned = byId('active-wild-shape');
  pinned.hidden = !active;
  pinned.replaceChildren();
  if (active) {
    const title = document.createElement('h3');
    title.textContent = 'Active Form · ' + active.name;
    const end = document.createElement('button');
    end.type = 'button';
    end.className = 'quiet';
    end.textContent = 'End Wild Shape';
    end.addEventListener('click', () => setActiveWildShape(null));
    pinned.append(title);
    const traits = document.createElement('div');
    traits.className = 'active-form-traits';
    renderActiveWildShapeNotes(traits, activeWildShapeNotes(active));
    pinned.append(traits);
    pinned.append(activeFormBonuses(active), end);
  }
  const beasts = byId('wild-shape-beasts');
  beasts.replaceChildren();
  for (const form of wildShapeBeasts) {
    if (!wildShapeEligible(form, rules) || (active?.stats && !active.custom && active.name === form.name)) continue;
    const item = document.createElement('li');
    const details = document.createElement('details');
    const heading = document.createElement('summary');
    heading.textContent = wildShapeFormLabel(form);
    details.append(heading, wildShapeInfo(form));
    if (form.notes) {
      const notes = document.createElement('p');
      notes.textContent = form.notes;
      details.append(notes);
    }
    appendShapeConfirmation(details, form);
    item.append(details);
    beasts.append(item);
  }
  const custom = sheet.customWildShapes ?? [];
  customFormsList.hidden = !custom.length;
  customFormsList.replaceChildren();
  for (const [index, form] of custom.entries()) {
    const item = document.createElement('li');
    const details = document.createElement('details');
    const heading = document.createElement('summary');
    heading.textContent = wildShapeFormLabel(form) + (wildShapeEligible(form, rules) ? '' : ' · Outside current limits');
    details.append(heading);
    if (form.notes) {
      const notes = document.createElement('p');
      notes.textContent = form.notes;
      details.append(notes);
    }
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'quiet';
    remove.textContent = 'Remove form';
    remove.addEventListener('click', () => {
      if (saveWildShapeForms(custom.filter((_, position) => index !== position))) {
        wildShapeFormStatus.textContent = 'Removed ' + form.name + '.';
        wildShapeForm.closest('details').querySelector('summary').focus();
      }
    });
    if (wildShapeEligible(form, rules)) appendShapeConfirmation(details, form);
    details.append(remove);
    item.append(details);
    customFormsList.append(item);
  }
}

wildShapeForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!wildShapeRules(sheet.fields)) return;
  const {formName, cr, swim, fly, notes, ac, hp, speed} = wildShapeForm.elements;
  const name = formName.value.trim();
  if (!name) {
    wildShapeFormStatus.textContent = 'Enter a form name.';
    formName.focus();
    return;
  }
  const form = {name, cr: Number(cr.value), swim: swim.checked, fly: fly.checked, notes: notes.value.trim()};
  form.abilities = Object.fromEntries(['STR', 'DEX', 'CON'].flatMap(ability => {
    const value = wildShapeForm.elements[ability].valueAsNumber;
    return Number.isInteger(value) ? [[ability, value]] : [];
  }));
  if (ac.value || hp.value || speed.value.trim()) {
    form.stats = [ac.value === '' ? null : Number(ac.value), hp.value === '' ? null : Number(hp.value), speed.value.trim()];
    form.custom = true;
  }
  if (saveWildShapeForms([...(sheet.customWildShapes ?? []), form])) {
    wildShapeForm.reset();
    wildShapeFormStatus.textContent = 'Added ' + name + '.';
  }
});
byId('level').addEventListener('input', renderWildShapeForms);
renderWildShapeForms();
