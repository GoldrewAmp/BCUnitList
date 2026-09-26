import requests
from bs4 import BeautifulSoup
import csv
import re
import time

startPos = 0
endPos = 780
unitCount = 780
# iron wall + summons, since they don't have pages
skip = [339, 729, 732, 734, 739, 755, 761, 764, 770, 775]
temporary_disable = [673] # 673 = cheetah cat

test_id = 776
test_specific = True
validate_all = not test_specific

talent_mappings = {
    "EX":  { "125": "10", "165": "10", "215": "10", "75": "1", "100": "1", "175": "10", "235": "10" },
    "RR": { "75": "10", "25": "5", "95": "10", "50": "1" },
    "SR": { "125": "10", "165": "10", "75": "1" },
    "UR": { "175": "10", "235": "10", "285": "10", "100": "1", "150": "1" }
}

ultra_talent_mappings = { "225": "10", "285": "10", "150": "1" }

talent_name_mappings = {
    "Strong Against": "Strong",
    "Dodge Attack": "Dodge",
    "Attack Up": "Strengthen",
    "Shield Piercing": "Shield Pierce",
    "Wave Attack": "Wave",
    "Mini-Wave": "Mini Wave",
    "Surge Attack": "Surge",
    "Mini-Surge": "Mini Surge",
    "Immune to Weaken": "Weaken Immune",
    "Weaken Immunity": "Weaken Immune",
    "Immune to Freeze": "Freeze Immune",
    "Immune to Slow": "Slow Immune",
    "Slow Immunity": "Slow Immune",
    "Immune to Knockback": "Knockback Immune",
    "Knockback Immunity": "Knockback Immune",
    "Immune to Waves": "Wave Immune",
    "Immune to Surge": "Surge Immune",
    "Surge Immunity": "Surge Immune",
    "Warp Immunity": "Warp Immune",
    "Immune to Warp": "Warp Immune",
    "Warp Blocker": "Warp Immune",
    "Curse Immunity": "Curse Immune",
    "Immune to Curse": "Curse Immune",
    "Immune to Toxic": "Toxic Immune",
    "Resist Weaken": "Weaken Resist",
    "Resist Freeze": "Freeze Resist",
    "Resist Slow": "Slow Resist",
    "Resist Knockback": "Knockback Resist",
    "Resist Wave": "Wave Resist",
    "Resist Curse": "Curse Resist",
    "Resist Toxic": "Toxic Resist",
    "Resist Surge": "Surge Resist",
    "Defense Buff": "Defense",
    "Attack Buff": "Attack",
    "Move Speed Up": "Move Speed",
    "Recover Speed Up": "Recover Speed",
    "Attack Frequency Up": "Attack Rate",
    "Survives": "Survive",
    "Tough Vs": "Resistant"
}

evo_mat_map = {
    "RedSeed": "Red_Seed",
    "Seed_red": "Red_Seed",
    "GreenSeed": "Green_Seed",
    "Seed_green": "Green_Seed",
    "YellowSeed": "Yellow_Seed",
    "Seed_yellow": "Yellow_Seed",
    "BlueSeed": "Blue_Seed",
    "Seed_blue": "Blue_Seed",
    "PurpleSeed": "Purple_Seed",
    "Seed_purple": "Purple_Seed",
    "RedFruit": "Red_Fruit",
    "GreenFruit": "Green_Fruit",
    "YellowFruit": "Yellow_Fruit",
    "BlueFruit": "Blue_Fruit",
    "PurpleFruit": "Purple_Fruit",
    "RainbowFruit": "Epic_Fruit",
    "RainbowSeed": "Epic_Seed",
    "Seed_rainbow": "Epic_Seed",
    "AkuFruit": "Aku_Fruit",
    "AkuSeed": "Aku_Seed",
    "Seed_aku": "Aku_Seed",
    "AncientFruit": "Elder_Fruit",
    "AncientSeed": "Elder_Seed",
    "GoldenFruit": "Gold_Fruit",
    "GoldSeed": "Gold_Seed",
    "RedStone": "Red_Stone",
    "GreenStone": "Green_Stone",
    "YellowStone": "Yellow_Stone",
    "BlueStone": "Blue_Stone",
    "PurpleStone": "Purple_Stone",
    "RedGem": "Red_Gem",
    "GreenGem": "Green_Gem",
    "YellowGem": "Yellow_Gem",
    "BlueGem": "Blue_Gem",
    "PurpleGem": "Purple_Gem",
    "RainbowStone": "Epic_Stone"
}

leveling_definitions = []
with open(f"./assets/unit_data/leveling_stats.csv", "r", newline="", encoding="utf-8") as file:
    reader = csv.reader(file, quoting=csv.QUOTE_MINIMAL)
    next(reader, None)
    for entry in reader:
        leveling_definitions.append(entry)

level_cap_definitions = []
with open(f"./assets/unit_data/level_cap_stats.csv", "r", newline="", encoding="utf-8") as file:
    reader = csv.reader(file, quoting=csv.QUOTE_MINIMAL)
    next(reader, None)
    for entry in reader:
        level_cap_definitions.append(entry)

def validate_ID(id, id_page, entered_values, entered_cost_values):
    page = load_ID_data(id_page).find("div", id="mw-content-text")

    try:
        sidebar = page.find("aside")

        idCheck = sidebar.find("h2").find("b").find(string=True,recursive=False)
        idCheck = int(idCheck) == int(entered_values[0])

        rarityCheck = sidebar.find("h2").find("i").find("a").text
        if rarityCheck.startswith("Normal Cat"):
            rarityCheck = entered_values[1] == "N"
        elif rarityCheck.startswith("Special Cat"):
            rarityCheck = entered_values[1] == "EX"
        elif rarityCheck.startswith("Rare Cat"):
            rarityCheck = entered_values[1] == "RR"
        elif rarityCheck.startswith("Super Rare Cat"):
            rarityCheck = entered_values[1] == "SR"
        elif rarityCheck.startswith("Uber Rare Cat"):
            rarityCheck = entered_values[1] == "UR"
        elif rarityCheck.startswith("Legend Rare Cat"):
            rarityCheck = entered_values[1] == "LR"
        else:
            return f"Invalid rarity descriptor {rarityCheck} ({id})"

        exclusiveCheck = page.find_all("table")
        if exclusiveCheck is None:
            exclusiveCheck = (entered_values[2] == "Y")
        else:
            temp = exclusiveCheck[0].find("b")
            if temp is None:
                exclusiveCheck = (entered_values[2] == "Y")
            else:
                if temp.text == "UNOBTAINABLE":
                    temp = exclusiveCheck[1].find("b")
                    if temp is None:
                        exclusiveCheck = (entered_values[2] == "Y")
                    else:
                        exclusiveCheck = temp.text
                        exclusiveCheck = (exclusiveCheck.endswith("EXCLUSIVE") and not exclusiveCheck.startswith("ENGLISH") and entered_values[2] == "N") or (entered_values[2] == "Y")
                else:
                    exclusiveCheck = temp.text
                    exclusiveCheck = ((exclusiveCheck.endswith("EXCLUSIVE") or exclusiveCheck.startswith("LIMITED CONTENT!")) and not exclusiveCheck.startswith("ENGLISH") and entered_values[2] == "N") or (entered_values[2] == "Y")

        names = [entry.find("b").text for entry in page.find("table", class_="translation_en").find_all("th", class_="cat_descname")]
        normalCheck = (len(names) > 0 and names[0] == entered_values[3]) or entered_values[3] == ""
        evolvedCheck = (len(names) > 1 and names[1] == entered_values[4]) or entered_values[4] == ""
        trueCheck = (len(names) > 2 and names[2] == entered_values[5]) or entered_values[5] == ""
        ultraCheck = (len(names) > 3 and names[3] == entered_values[6]) or entered_values[6] == ""
        if test_specific:
            print(names)
            print(entered_values[3:7])

        levelData = 0
        if entered_cost_values[1] == "":
            filter_name = ""
            match entered_values[1]:
                case "EX" | "RR": # Most often, EX units use default rare XP growth
                    filter_name = "GachaRare"
                case "SR":
                    filter_name = "GachaSR"
                case "UR" | "LR":
                    filter_name = "UR"
                case "N" | _:
                    return f"Normal cats do not have default leveling! ({id})"
            levelData = next(filter(lambda x: x[0] == filter_name, leveling_definitions), None)
        else:
            levelData = next(filter(lambda x: x[0] == entered_cost_values[1], leveling_definitions), None)
        if levelData is None:
            return f"Undefined leveling cost found! ({id}) ({entered_cost_values[1]})"
        
        levelCapData = next(filter(lambda x: x[0] == ("Default" if entered_values[7] == "" else entered_values[7]), level_cap_definitions), None)
        if levelCapData is None:
            return f"Undefined level cap found! ({id}) ({entered_values[7]})"

        levelCheck = page.find("div", class_="upgrade-cost")

        if levelCheck is None:
            if levelCapData[1] != "1":
                return f"Missing level up costs on wiki, or unit should have a level cap of 1! ({id})"
            else:
                levelCheck = True
        else:
            # Only a mild abomination of nested list comprehensions
            levelCheck = [i.text.strip().replace(",", "") for table_row in levelCheck.find("tbody").find_all("tr") if (table_row.get("class") is None or "bg-orange2" not in table_row.get("class")) for i in table_row.find_all("td") if (i.get("class") is None or "bg-orange2" not in i.get("class"))]
            if test_specific:
                print(levelData[1:])
                print(levelCheck)

            levelCheck = len(list(filter(lambda x: x == False, [levelCheck[i] == levelData[i + 1] for i in range(0, int(levelCapData[1]))]))) == 0

        levelCapCheck = [i for i in page.find("table", class_="stats-table").find_all("tr") if i.get("class") is None or "hideme" not in i.get("class")][-1].find("td").decode_contents()
        levelCapCheck = re.sub(r'<br/>.*', '', levelCapCheck).strip().replace("Lv.", "").split("+")
        if test_specific:
            print(levelCapCheck)

        if len(levelCapCheck) == 1:
            levelCapCheck.append("0")
        levelCapCheck = levelCapCheck[0] == levelCapData[1] and levelCapCheck[1] == levelCapData[2]

        orbCount = 0

        talentCheck = page.find("span", id="Talents_2") or page.find("span", id="Talents")
        if talentCheck is None:
            talentCheck = entered_values[9] == ""
        else:
            orbCount += 1
            talentCheck = [[i.find("b").text, re.sub(r'.*\((Total )?Cost: (\d+).*', r'\2', i.text)] for i in talentCheck.parent.find_next("ul").find_all("li")]
            parsedTalents = parseEnteredTalents(entered_values[9])
            cleanedTalents = [cleanScrapedTalent(i, entered_values[1], False) for i in talentCheck]
            if test_specific:
                print(parsedTalents)
                print(cleanedTalents)
            talentCheck = parsedTalents == cleanedTalents

        ultraTalentCheck = page.find("span", id="Ultra_Talents_2") or page.find("span", id="Ultra_Talents")
        if ultraTalentCheck is None:
            ultraTalentCheck = entered_values[10] == ""
        else:
            utEntries = ultraTalentCheck.parent.find_next("ul").find_all("li")
            orbRemoval = [i for i in utEntries if "talent orb" not in i.text.lower()]
            if len(orbRemoval) < len(utEntries):
                orbCount += 1

            ultraTalentCheck = [[i.find("b").text, re.sub(r'.*\((Total )?Cost: (\d+).*', r'\2', i.text)] for i in orbRemoval]
            parsedUltraTalents = parseEnteredTalents(entered_values[10])
            cleanedUltraTalents = [cleanScrapedTalent(i, entered_values[1], True) for i in ultraTalentCheck]
            if test_specific:
                print(parsedUltraTalents)
                print(cleanedUltraTalents)
            talentCheck = parsedTalents == cleanedTalents
            ultraTalentCheck = parsedUltraTalents == cleanedUltraTalents

        cleanedNPCosts = find_np_costs(page)
        npCostCheck = entered_cost_values[13] == cleanedNPCosts[0] and entered_cost_values[25] == cleanedNPCosts[1]
        if test_specific:
            print(f"TF: {entered_cost_values[13]}, UF: {entered_cost_values[25]}")
            print(f"TF: {cleanedNPCosts[0]}, UF: {cleanedNPCosts[1]}")

        tfCostCheck = True
        ufCostCheck = True

        fruit = page.find("div", class_="catfruit-evolution-mobile")
        if fruit is not None:
            fruit = page.find_all("table", class_="article-table")
            cleanedTFMaterialCost = find_form_costs(fruit[0])
            cleanedUFMaterialCost = find_form_costs(fruit[1])

            for i in range(0, 11):
                tfCostCheck = tfCostCheck and cleanedTFMaterialCost[i] == entered_cost_values[i + 2]
                ufCostCheck = ufCostCheck and cleanedUFMaterialCost[i] == entered_cost_values[i + 14]

            if test_specific:
                print(cleanedTFMaterialCost)
                print(entered_cost_values[2:13])
                print(cleanedUFMaterialCost)
                print(entered_cost_values[14:25])

        orbCountCheck = f"{orbCount}" == entered_values[8]
        if test_specific:
            print(orbCount)
            print(entered_values[8])

        return [idCheck, rarityCheck, exclusiveCheck, normalCheck, evolvedCheck, trueCheck, ultraCheck, levelCheck, levelCapCheck, talentCheck, ultraTalentCheck, npCostCheck, tfCostCheck, ufCostCheck, orbCountCheck]
    except Exception as e:
        print(repr(e))
        return f"Unable to read page format for id {id}"

def load_ID_data(id_page):
    req = requests.get(id_page, headers = {
        "User-Agent": "BCUnitListBot",
        "Accept-Language": "en",
        "Accept": "text/html"
    })
    if req.status_code != 200:
        raise Exception("Advancing too fast, connection throtled!")
    
    return BeautifulSoup(req.content, 'html.parser')

def parseEnteredTalents(talent_string):
    return [[re.sub("[0-9]+", "", e).replace("_", " "), re.sub("[^0-9]+", "", e)] for e in talent_string.split("-")]

def cleanScrapedTalent(unclean, rarity, is_ultra):
    if is_ultra:
        return [talent_name_mappings[unclean[0]] if unclean[0] in talent_name_mappings else unclean[0], ultra_talent_mappings[unclean[1]]]
    else:
        return [talent_name_mappings[unclean[0]] if unclean[0] in talent_name_mappings else unclean[0], talent_mappings[rarity][unclean[1]]]

def find_np_costs(page):
    output = ["", ""]

    talentCheck = page.find("span", id="Talents_2") or page.find("span", id="Talents")
    if talentCheck is not None:
        talentCheck = [re.sub(r'.*\((Total )?Cost: (\d+).*', r'\2', i.text) for i in talentCheck.parent.find_next("ul").find_all("li") if re.match(r'.*\((Total )?Cost: (\d+).*', i.text)]
        output[0] = "-".join(talentCheck)

    ultraTalentCheck = page.find("span", id="Ultra_Talents_2") or page.find("span", id="Ultra_Talents")
    if ultraTalentCheck is not None:
        ultraTalentCheck = [re.sub(r'.*\((Total )?Cost: (\d+).*', r'\2', i.text) for i in ultraTalentCheck.parent.find_next("ul").find_all("li") if re.match(r'.*\((Total )?Cost: (\d+).*', i.text)]
        output[1] = "-".join(ultraTalentCheck)

    return output

def find_form_costs(table): # up to 5 materials, their amount, and xp cost to TF/UF
    output = ["", "", "", "", "", "", "", "", "", "", ""]
    evo_costs, xp_cost = table.find_all("tr")[:2]
    evo_mats = [re.sub(r'/wiki/File:(.+)\.png', r'\1', img["href"]) for img in evo_costs.find_all("a")]
    evo_mats = fix_evo_mat_names(evo_mats)
    evo_mat_amts = [re.sub(r'[^0-9]+', '', td.find(string=True, recursive=False)) for td in evo_costs.find_all("td")]
    evo_mat_amts = [val for val in evo_mat_amts if re.match(r'[0-9]+', val)]
    xp_cost_amt = re.sub(r'[^0-9]+', '', xp_cost.find("td").find(string=True, recursive=False))

    if len(evo_mats) > 0 and len(evo_mat_amts) == len(evo_mats) and re.match(r'[0-9]+', xp_cost_amt):
        for idx, x in enumerate(evo_mats, start=0):
            output[2 * idx + 1] = x
        for idx, x in enumerate(evo_mat_amts, start=0):
            output[2 * idx + 2] = x
        output[0] = xp_cost_amt
        return output
    
    return output

def fix_evo_mat_names(evo_mat_list):
    if any([x not in evo_mat_map for x in evo_mat_list if x != "Blank"]): # Report any invalid evo material types and terminate early
        print(f"Unexpected evo material found in {evo_mat_list}")
        return

    # CapitalCase to snake_case to match other file names
    return [evo_mat_map[x] for x in evo_mat_list if x != "Blank"]


###############################################################################################################################################


def preload_ID_links():
    r = requests.get('https://battlecats.miraheze.org/wiki/Cat_Release_Order', headers={
        "User-Agent": "BCUnitListBot",
        "Accept-Language": "en",
        "Accept": "text/html"
    })
    soup = BeautifulSoup(r.content, 'html.parser')
    s = soup.find('div', id='mw-content-text').find('table', class_=['article-table','sortable','cro_table','jquery-tablesorter']).find('tbody').find_all('tr')
    
    skip_first_two = 2
    idData = []
    for entry in s:
        if skip_first_two > 0:
            skip_first_two -= 1
            continue

        rowLink = entry.find_all('td')[2]
        idData.append("https://battlecats.miraheze.org" + rowLink.find("a")["href"])
    
    return idData

def preload_csv(num):
    output = []
    for i in range(0, 100 * num, 100):
        with open(f"./assets/unit_data/units_{i}.csv", "r", newline="", encoding="utf-8") as file:
            reader = csv.reader(file, quoting=csv.QUOTE_MINIMAL)
            next(reader, None)
            for entry in reader:
                output.append(entry)

    return output

def preload_data_csv(num):
    output = []
    for i in range(0, 100 * num, 100):
        with open(f"./assets/unit_data/unit_costs_{i}.csv", "r", newline="", encoding="utf-8") as file:
            reader = csv.reader(file, quoting=csv.QUOTE_MINIMAL)
            next(reader, None)
            for entry in reader:
                output.append(entry)

    return output

def report_status(id, validation_result, file):
    if isinstance(validation_result, str):
        file.write(validation_result + "\n")
    if not validation_result[0]:
        file.write(f"Unable to validate ID. Cannot continue validating unit labelled as ID {id}\n")
        return
    if not validation_result[1]:
        file.write(f"Incorrect rarity for unit {id}\n")
    if not validation_result[2]:
        file.write(f"Unit's availability in GL is incorrect for unit {id}\n")
    if not validation_result[3]:
        file.write(f"Incorrect normal form name for unit {id}\n")
    if not validation_result[4]:
        file.write(f"Incorrect evolved form name for unit {id}\n")
    if not validation_result[5]:
        file.write(f"Incorrect true form name for unit {id}\n")
    if not validation_result[6]:
        file.write(f"Incorrect ultra form name for unit {id}\n")
    if not validation_result[7]:
        file.write(f"Incorrect level formula is used for unit {id}\n")
    if not validation_result[8]:
        file.write(f"Incorrect level cap is used for unit {id}\n")
    if not validation_result[9]:
        file.write(f"Incorrect talents for unit {id}\n")
    if not validation_result[10]:
        file.write(f"Incorrect ultra talents for unit {id}\n")
    if not validation_result[11]:
        file.write(f"Incorrect NP costs for unit {id}\n")
    if not validation_result[12]:
        file.write(f"Incorrect True form material/XP cost for unit {id}\n")
    if not validation_result[13]:
        file.write(f"Incorrect Ultra form material/XP cost for unit {id}\n")
    if not validation_result[14]:
        file.write(f"Incorrect Talent Orb count for unit {id}\n")

links = preload_ID_links()
data = preload_csv((unitCount // 100) + 1)
cost_data = preload_data_csv((unitCount // 100) + 1)

with open("validation_log.txt", "w", buffering=1) as f:
    if test_specific:
        report_status(test_id, validate_ID(test_id, links[test_id], data[test_id], cost_data[test_id]), f)

    if validate_all:
        for i in range(startPos, endPos):
            if i in skip or i in temporary_disable:
                continue
                
            report_status(i, validate_ID(i, links[i], data[i], cost_data[i]), f)
            print(f"{i - startPos}/{(endPos - startPos)}")
            time.sleep(0.2)
        
        print("Done!")