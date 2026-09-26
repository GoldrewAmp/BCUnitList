const ORB_MAP = {
    "traits": ["Red", "Floating", "Dark", "Metal", "Angel", "Alien", "Zombie", "Relic", "Aku"],
    "types": ["Attack", "Defense", "Massive Damage", "Resistant", "Tough Vs."],
    "encoded_types": ["Attack", "Defense", "Massive_Damage", "Resistant", "Strong"],
    "type_mults": {
        "atk": {
            "Attack": [1, 2, 3, 4, 5],
            "Massive_Damage": [1.1, 1.2, 1.3, 1.4, 1.5],
            "Strong": [1.06, 1.12, 1.18, 1.24, 1.3],
            "Colossus_Slayer": [1.05, 1.1, 1.25, 1.4, 1.6],
            "Boost_Stories_of_Legend": [1.05, 1.1, 1.2, 1.3, 1.5],
            "Boost_Uncanny_Legends": [1.05, 1.1, 1.2, 1.3, 1.5]
        },
        "def": {
            "Defense": [0.96, 0.92, 0.88, 0.84, 0.8],
            "Resistant": [0.95, 0.9, 0.85, 0.8, 0.75],
            "Strong": [0.98, 0.96, 0.94, 0.92, 0.9],
            "Colossus_Slayer": [0.95, 0.9, 0.85, 0.8, 0.7],
            "Boost_Stories_of_Legend": [0.952380952381, 0.909090909091, 0.833333333333, 0.769230769231, 0.666666666667],
            "Boost_Uncanny_Legends": [0.952380952381, 0.909090909091, 0.833333333333, 0.769230769231, 0.666666666667]
        }
    },
    "ranks": ["D", "C", "B", "A", "S"],
    "abilities": ["Mini-Deathsurge", "Resist Waves", "Cash Back", "Resist Knockback", "Boost Stories of Legend", "Colossus Slayer", "Cat Cannon Charge",
        "Resist Toxic", "Dodge Attack (All)", "Resist Slow", "Resist Curse", "Boost Uncanny Legends", "Single Surge Counter", "Berserker", "Shortened Cooldown",
        "Resist Freeze", "Resist Weaken", "Cost Down", "Resist Surges", "First Bounty Up", "Resist Explosions"],
    "encoded_abilities": ["Mini_Deathsurge", "Resist_Waves", "Cash_Back", "Resist_Knockback", "Boost_Stories_of_Legend", "Colossus_Slayer", "Cat_Cannon_Charge",
        "Resist_Toxic", "Dodge_Attack", "Resist_Slow", "Resist_Curse", "Boost_Uncanny_Legends", "Single_Surge_Counter", "Berserker", "Shortened_Cooldown",
        "Resist_Freeze", "Resist_Weaken", "Cost_Down", "Resist_Surges", "First_Bounty_Up", "Resist_Explosions"],

};
export default ORB_MAP;