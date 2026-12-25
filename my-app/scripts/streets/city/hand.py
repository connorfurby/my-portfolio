# Campus drives the City does not draw curbs for, traced from the 2022 leaf-off
# photograph: name, half the paved width, and the line, in game metres.
TRACED = [
    ('Observatory Dr', 4.3, [-3303,-206, -3275,-204.5, -3050,-201, -2790,-199, -2583,-196.5, -2420,-195, -2319,-194, -2297,-193.5, -2276,-194, -2259,-199, -2241,-207, -2223,-214, -2197,-221, -2162,-220.5, -2138,-217, -2115,-211, -2085,-205, -2056,-202, -2026,-200.5, -1997,-202, -1968,-205, -1938,-207, -1891,-207, -1865,-205, -1838,-197, -1800,-177, -1784,-165, -1769,-152]),
    ('Observatory Dr', 3.6, [-1769,-152, -1737,-141, -1687,-134, -1648,-133, -1614,-131, -1589,-130, -1570,-134, -1546,-146, -1528,-156, -1512,-164, -1498,-176, -1486,-190, -1476,-204, -1470,-218, -1466,-226, -1460,-230, -1453,-229, -1448,-222, -1447,-206, -1447,-180, -1442,-174, -1431,-172.5, -1344,-172.5]),
    ('N Charter St', 4.4, [-1769,-152, -1773,-140, -1782,-112, -1789,-80, -1793.5,-45, -1794,0, -1795.5,60, -1794,110, -1789,135, -1784,149]),
    ('Linden Dr', 4.9, [-2584,-108, -2577,-96, -2569,-82, -2557,-68, -2541,-58, -2520,-52, -2500,-49.5, -2320,-48, -2144,-46, -1997,-45, -1793.5,-45]),
    ('Elm Dr', 4.0, [-2601,-331, -2590,-316, -2587,-295, -2586,-196.5, -2584,-108]),
    ('Babcock Dr', 4.6, [-2318,-349, -2319,-330, -2319,-194, -2321,-110, -2325,-48, -2325.5,28, -2323,50, -2316,70, -2303,85, -2287,93, -2258,106, -2206,134]),
    # Two one-way lanes with the lawn between them, and the two links across it.
    ('Henry Mall', 2.6, [-2138.4,-46, -2138.4,142]),
    ('Henry Mall', 2.6, [-2115.6,-46, -2115.6,143]),
    ('Henry Mall', 2.0, [-2138.4,-5.5, -2115.6,-5.5]),
    ('Henry Mall', 2.0, [-2138.4,49.5, -2115.6,49.5]),
    ('Lathrop Dr', 2.7, [-1795,50, -1683,51, -1667,60, -1658,70, -1645,80, -1630,89, -1618,95, -1608,96, -1595,95, -1580,91, -1566,87, -1550,85, -1530,87, -1515,88, -1502,83, -1494,75, -1484,67, -1470,60, -1455,57, -1430,56, -1400,55, -1342,55]),
    ('Lincoln Dr', 2.3, [-1561,86, -1560,76, -1552,62, -1546,50, -1543,40, -1544,28, -1550,17, -1560,11, -1580,8, -1600,3, -1607,-5, -1608,-22]),
    ('Lincoln Dr', 2.3, [-1600,-100, -1597,-115, -1592,-130.5]),
    ('Tripp Cir', 3.3, [-2319,-306, -2235,-306, -2215,-311, -2207,-324]),
    # Three that hand-built blocks stand along keep the line those were built to.
    ('University Ave', 8.3, [-2137,142.4, -2110,143.5, -2070,144.6, -1855,148.2, -1080,161.2]),
    ('State St', 4.4, [-1074,-21.5, -964,-21, -874,-19.1, -545,-11.5, -273,-5.9, -170,-3.8]),
    ('Langdon St', 4.6, [-443,-459, -538.7,-365.5, -683.7,-226.5, -779.6,-135.5, -789,-127.5, -800,-121.5, -813.6,-117.8, -830,-117.6, -914,-119.9, -1077,-123.8, -1338,-129.4]),
    ('N Lake St', 5.0, [-1070.5,-216, -1070.5,-178, -1071.5,-104, -1073,-52, -1076,10, -1079.5,70, -1081,132, -1081,161]),
]
# Breaks where a curb was drawn over the line.
JOINS = [((a, b), (c, d)) for a, b, c, d in [
    (1507,-1452, 1500,-1446), (1220,-1176, 1213,-1169), (1061,-1022, 1068,-1028), (148,-746, 81,-681),
    (664,-642, 701,-676), (648,-625, 639,-618), (745,-719, 802,-772), (581,-561, 537,-520), (427,-413, 370,-359),
    (226,-219, 175,-169), (-318,-329, -305,-314), (202,22, 207,28), (846,-220, 840,-216), (493,-21, 533,-54),
    (550,-64, 593,-106), (660,-74, 590,9), (190,446, 135,501), (-3404,-221, -3394,-217), (-1338,238, -1347,278),
    (-2023,252, -2023,328), (-844,815, -878,848), (-2669,829, -2676,835), (-2380,816, -2403,837), (-369,984, -404,1054),
    (-1203,1160, -1210,1165), (-537,982, -559,1022), (-554,1163, -567,1156), (-1360,887, -1367,826), (-863,868, -843,879),
    (-1036,800, -1089,784), (-2032,275, -2023,275), (654,-203, 673,-182)]]
# Pieces that are walks, or the same street drawn twice: a spot on each.
DROPS = [
    (-1480,-77, 8), (-1480,-28, 8), (-1357,-45, 9), (-1604,-60, 6), (-1364,-25, 9),         # the walks round Bascom Hill
    (-1144,55), (-1209,100), (-1212,230), (-1216,350), (-1218.5,470), (-1223.5,740),   # East Campus Mall, on foot only: see verge.ts
    (-2066,-20, 6), (-2579.5,-107.6, 1.5), (-1074,-75, 8), (-1072,-170, 5), (-1077,20, 6), (-1765,50), (-3585,-700),
]
# Half widths where the curbs mislead.
WIDTH = {'E Washington Ave': 15, 'John Nolen Dr': 13, 'Campus Dr': 5.2}
# Streets whose line runs down one side of the road: a spot, and how far to move it.
NUDGE = [((390,227), (-3.2,-3))]
# Stretches that are gone: a box, and what is inside it is cut out of the line.
CUTS = [
    (-3056,-2921, -112,-78),   # Linden Dr, closed for good between Easterday Ln and Colwood Dr by the vet school
    (-2141,-2105, 780,802),    # the end of Jefferson St, and the two by the Square, stop short of a building
    (-233,-204, -52,-24), (-238,-204, 20,48),
]
# Streets that bend round what stands on them: a spot, how far either way, and how far to move.
BENDS = [
    ((345,-335), 85, (3.4,3.4)), ((-733,246), 70, (-2.9,-3.2)), ((-1488,560), 70, (1,0)), ((-1072,-60), 60, (-1.4,0)),
    ((-590,-35), 45, (-1.2,-1.2)), ((-726,-42), 40, (-1.2,-1.2)), ((-504,-42), 46, (1.9,-1.9)),
]
# Streets that are narrower there than their curbs were read: a spot and half the width.
TRIM = [((345,-335), 13.4), ((-733,246), 5.2), ((-504,-42), 5.1), ((-1488,560), 4.1), ((113,215), 5.2)]
DRIVES = {'Lathrop Dr', 'Lincoln Dr', 'Henry Mall', 'Tripp Cir', 'Kronshage Dr', 'Willow Dr', 'Herrick Dr', 'Easterday Ln', 'Colwood Dr',
          'Farm Pl', 'Gifford Pinchot Dr', 'Lorch St', 'Fitch Ct'}
MAIN = {'University Ave', 'Campus Dr', 'W Johnson St', 'E Johnson St', 'W Gorham St', 'E Gorham St', 'W Washington Ave', 'E Washington Ave',
        'John Nolen Dr', 'N Park St', 'S Park St', 'Regent St', 'Monroe St', 'Williamson St', 'S Blair St', 'N Blair St', 'Proudfit St', 'State St'}
THROUGH = {'Observatory Dr', 'Linden Dr', 'N Charter St', 'Babcock Dr', 'Walnut St', 'W Dayton St', 'N Randall Ave', 'N Breese Ter', 'N Broom St',
           'S Broom St', 'N Bassett St', 'S Bassett St', 'N Mills St', 'Highland Ave', 'N Lake St', 'N Frances St', 'Wisconsin Ave', 'E Wilson St', 'N Bedford St',
           'S Bedford St', 'North Shore Dr', 'Sherman Ave', 'N Baldwin St', 'S Baldwin St', 'N Ingersoll St', 'S Ingersoll St', 'E Mifflin St', 'W Mifflin St',
           'S Mills St', 'Langdon St', 'Elm Dr', 'Commonwealth Ave', 'N Fairchild St', 'S Fairchild St', 'E Doty St', 'W Doty St', 'N Webster St', 'S Webster St',
           'E Main St', 'W Main St', 'N Pinckney St', 'S Pinckney St', 'N Carroll St', 'S Carroll St', 'King St', 'Martin Luther King Jr Blvd', 'Engineering Dr'}
# Through streets with no line down the middle.
BARE = {'State St', 'Observatory Dr', 'Linden Dr', 'N Charter St', 'Babcock Dr', 'Elm Dr', 'Langdon St', 'Engineering Dr', 'N Frances St', 'N Lake St', 'E Mifflin St',
        'W Mifflin St', 'E Main St', 'W Main St', 'N Pinckney St', 'S Pinckney St', 'N Carroll St', 'S Carroll St', 'E Doty St', 'W Doty St', 'Martin Luther King Jr Blvd',
        'N Ingersoll St', 'S Ingersoll St', 'Commonwealth Ave', 'Wisconsin Ave', 'E Wilson St', 'King St'}
ONEWAY = {'W Johnson St', 'E Johnson St', 'W Gorham St', 'E Gorham St', 'University Ave', 'Campus Dr', 'N Broom St', 'N Bassett St', 'S Bassett St'}
SQUARE = {'W Mifflin St', 'E Mifflin St', 'N Pinckney St', 'S Pinckney St', 'W Main St', 'E Main St', 'N Carroll St', 'S Carroll St'}
