// What the camera passes on each long take, in order: name, note, and the spot
// on the map (metres from the Capitol) where its sign comes up.
export type Sign = [name: string, note: string, x: number, z: number]
export const takeSigns: Record<string, Sign[]> = {
  work: [
    ["100 State", "Rapid buses still run on these blocks", -170, -2],
    ["Orpheum Theatre", "On State Street since 1927", -205, -4],
    ["Overture Center", "Concerts, Broadway and a free gallery", -300, -6],
    ["300 State", "Past Johnson and Gorham", -400, -9],
    ["Peace Park", "Lisa Link Peace Park, 400 block", -560, -12],
    ["Flock to State", "The painted, bus-free blocks", -660, -14],
    ["500 State", "Gilman Street to Frances", -745, -16],
    ["600 State", "State Street Brats and the campus end", -900, -19],
    ["Library Mall", "Where State Street meets campus", -1050, -21],
    ["East Campus Mall", "Past Pres House and the University Club", -1204, 6],
    ["Chazen Museum", "Under the gallery bridge", -1210, 70],
    ["University Avenue", "One way west", -1240, 158],
    ["Vilas Hall", "South side, at Park Street", -1320, 156],
    ["Grainger Hall", "Wisconsin School of Business", -1390, 156],
    ["Luther Memorial", "Across from Lathrop Hall", -1470, 156],
    ["Chemistry", "Across from Chamberlin Hall", -1590, 154],
    ["Morgridge Hall", "Home of computer science", -1700, 152],
    ["Randall Avenue", "A left toward the stadium", -1950, 146],
    ["Union South", "Badger Bash on the plaza", -2026, 250],
    ["Memorial Arch", "Game day at the old Camp Randall gate", -2034, 394],
    ["Camp Randall", "Night game", -2190, 384],
    ["Fourth quarter", "Time for one more play", -2322, 474],
  ],
  skills: [
    ["Memorial Union", "Sunburst chairs and live music", -1180, -274],
    ["Park Street", "Science Hall on the right", -1330, -238],
    ["Bascom Hill", "The climb to class", -1372, -79],
    ["Bascom Hall", "Abe Lincoln out front", -1520, -73],
    ["Carillon Tower", "Bells above the lake", -1600, -106],
    ["Observatory Drive", "Along the ridge", -1720, -135],
    ["Washburn Observatory", "Looking up since 1881", -1850, -148],
  ],
}
// How many screens of scrolling each take lasts.
export const screens: Record<string, number> = { work: 24, skills: 12.5 }
