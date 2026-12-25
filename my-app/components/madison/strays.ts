import type { Bit, Limb } from "./engine"
import type { Base, FoeSpec } from "./invaders"
import type { Habit } from "./menagerie"

// The third lot. They turned themselves into whatever they saw first, and came in
// families: a kitchen, a desk drawer, a toy box. One to a row:
//   name|manners|legs|arms|eyes@height|shape|health,speed,hurt|wave|habit|role|tell
// Legs: 2 or 4 or 6, 0 floats, s a spring, w wheels, t tentacles.
// Arms: - none, a arms, c claws, w wings, n thin ones.
// Shape, in tenths of a metre: "w.h.d:abc" goes on top of the last one. With
// "+x,y,z/" in front it goes just there, and with "~" on both sides. "!" lights it.
export type Stray = `x-${string}`
const { max, min, round } = Math
const lists: Record<string, string> = {
  kitchen: `
Toaster|blip|4|-|2@7|14.9.8:cdd 12.2.6:99a +-3,10,0/3.4.6:c84 +3,10,0/3.4.6:c84|96,2.6,10|2||Two slots, both loaded|Wait for the pop, then duck
Butter knife|skitter|2|n|2@12|3.9.2:643 4.14.1:dde|44,5.8,9|3||Fast, and not very sharp|Thin from the side. Aim when it turns
Egg timer|fuse|2|-|2@5|9.7.9:fff 9.5.9:fc4 3.2.3:e44|52,4.6,45|4|pop|Three minutes, and it has used two of them|It’s ticking. Pop it early
Ladle|lobber|2|n|1@17|2.13.2:99a 9.4.9:cdd +0,17,0/7.1.7:e52|70,2.6,11|4||Serves soup from a long way off|Watch for the backswing
Colander|warden|4|-|2@6|8.3.8:99a 14.7.14:cdd +0,9,0/11.2.11:445|110,2.3,8|9||Covers its friends, with holes in it|Get inside the bubble
Whisk|skitter|s|-|2@4|3.6.3:c33 ~3,7,0/1.10.1:dde +0,7,3/1.10.1:dde +0,7,-3/1.10.1:dde +0,16,0/7.1.7:dde|48,5.4,7|5|panic|Beats everything it touches|Speeds up when it’s hurt
Salt|gnat|0|-|2@3|5.6.5:eef 5.2.5:99a|16,7,3|5||A pinch of them|Never just the one
Pepper|gnat|0|-|2@3|5.6.5:434 5.2.5:99a|18,7.2,4|6|pop|Makes everybody sneeze|Goes off in a puff
Blender|boxer|4|-|2@4|11.7.11:e44 9.10.9:bee +0,8,0/8.5.8:f7a! 10.2.10:334|210,2.1,18|10|thorns|Lid’s off|Don’t stand next to it
Waffle iron|chewer|4|c|2@4|13.4.12:445 13.2.12:c84 13.4.12:445 +0,5,8/4.2.5:222|120,3.4,20|8||Closes on turrets|It opens before it bites
Teacup|gumdrop|2|a|2@6|9.9.9:fde ~7,4,0/2.5.2:fde +0,9,0/8.1.8:b63|118,2.6,10|8||Breaks into smaller cups|Mind the pieces
Corkscrew|gopher|2|n|1@14|2.4.2:99a 3.3.3:cdd 2.3.2:99a 3.3.3:cdd 9.3.3:c33|84,4.2,11|7||Goes through the floor, naturally|The ground turns before it comes up
Rolling pin|ram|w|-|2@7|17.7.7:da6 ~11,2,0/5.3.3:c84|200,2.9,24|9||Flattens things|Step aside, then turn round
Fondue|blip|4|a|2@6|13.8.13:c33 12.1.12:fc4! ~4,9,3/2.2.2:fc4! +0,9,0/1.9.1:99a|130,2.2,10|6|slick|Leaves cheese everywhere|Don’t follow it, you’ll slip`,
  desk: `
Stapler|chewer|4|-|2@7|7.3.16:333 7.4.16:e33 +0,3,8/5.2.2:cdd|104,3.8,22|5||Chews through paper, and turrets|It opens wide first
Pencil|skitter|2|n|2@12|4.2.4:f8a 4.12.4:fc3 3.3.3:eca 1.2.1:222|40,6,6|2||Has made a few mistakes|Runs in straight lines
Eraser|blip|2|a|2@7|11.10.6:f9b 11.5.6:48c|96,2.7,8|4|mend|Rubs out whatever you did to it|Keep at it or it’s good as new
Paper plane|gnat|0|-|2@2|12.1.10:fff 2.3.12:eef|15,8,3|5||Folded in a hurry|Come at you in a flock
Hole punch|spotter|2|-|1@13|9.5.9:445 7.5.7:667 8.4.10:99a +0,12,6/3.3.2:f33!|92,2.6,20|8||One neat hole from a very long way|The red dot is you
Overdue book|blip|2|a|2@8|12.15.4:a33 +1,1,0/11.13.5:fec +0,10,3/7.2.1:fd4|110,2.6,9|4||It’s been out since 1974|Slow. It’s in no hurry now
Bookworm|gopher|6|-|2@5|8.6.8:8c5 +0,1,-8/7.5.8:7b4 +0,1,-15/6.4.7:6a3 +0,5,2/9.2.3:334|80,4,9|6||Eats its way through the stacks|Comes up where the ground crumbles
Sticky note|blip|2|n|2@7|12.12.2:fe6 12.3.1:fd4|60,3.4,6|3|slick|Reminds you of something|Leaves glue where it’s been
Desk lamp|lobber|4|-|0@0|10.2.10:445 2.9.2:99a 2.2.7:99a +0,11,7/8.5.8:e52 +0,10,7/6.1.6:ffb!|74,2.4,12|6||Looks at you till you’re warm|The bulb is the soft spot
Highlighter|blip|2|a|2@8|7.11.7:cf4 8.5.8:334 5.3.5:ef5!|84,3,8|5|cheer|Makes everybody nearby stand out|Deal with it first
Abacus|gumdrop|4|-|0@0|16.2.3:a63 ~7,2,0/2.14.3:a63 +0,5,0/12.3.4:e44 +0,9,0/12.3.4:4ae +0,13,0/12.3.4:fc4 16.2.3:a63|150,2.3,11|9||Adds up to more than one|Subtract the small ones
Inkwell|blip|4|-|2@4|11.8.11:235 6.3.6:235 +0,10,0/1.13.5:fff|78,2.9,9|5|slick|Blots|Go round the puddle
Filing cabinet|boxer|2|a|2@17|11.7.9:7a8 11.7.9:8b9 11.7.9:7a8 ~0,3,5/4.1.1:dde +0,10,5/4.1.1:dde|330,1.8,20|11||Three drawers of nothing good|Unlocked at the back
Thesis|warden|2|a|2@14|12.4.9:fff 12.4.9:eee 12.4.9:fff 12.3.9:36a|150,2.1,10|10||Four hundred pages of cover for the others|Nobody reads past the front. Go round`,
  dorm: `
Laundry pile|gumdrop|0|a|2@7|18.6.16:48c 14.5.12:e66 10.4.9:fff 6.3.6:fc4|150,2,8|7||Comes apart into more laundry|Never gets smaller, really
Sock|skitter|2|-|2@11|6.14.6:fff 6.3.6:c33 +0,0,5/6.5.7:fff|38,5.6,5|2||Looking for the other one|There’s always just one. Then there isn’t
Ramen cup|blip|2|n|2@7|10.11.10:fff +0,4,0/11.3.11:e33 9.1.9:fc6 +3,10,3/1.6.1:c84|80,2.9,9|3||Three minutes old and boiling|Steam means it’s about to throw
Alarm clock|fuse|2|-|2@7|12.12.6:e44 ~4,12,0/4.4.4:fd4 +0,3,4/8.8.1:fff|56,4.8,50|5|pop|Goes off|Seven in the morning, every time
Mini fridge|boxer|4|-|2@11|13.17.12:eef +0,7,6/13.1.1:99a +5,10,7/1.4.1:556|260,1.9,16|9||Hums. Cold inside|The coils at the back are the weak spot
Lava lamp|lobber|0|-|0@0|8.3.8:99a 7.12.7:f5a! +1,5,0/3.3.8:fd4! 5.3.5:99a|76,2.6,12|6||Throws the hot bits|It glows before it does
Bunk bed|ram|4|-|2@9|18.3.10:36a ~8,3,0/2.8.8:a63 18.3.10:36a 6.2.8:fff|280,2.5,26|11||Sleeps two, flattens one|Can’t turn. Let it go past
Box fan|saucer|0|-|0@0|14.14.4:fff +0,1,2/11.11.1:abc ~2,4,3/3.3.1:778 +0,5,3/3.3.1:334|88,5.4,9|6||Found out it could fly|Aim for the hub
Extension cord|gopher|0|-|2@3|6.4.6:f83 +0,0,-8/3.3.10:f83 +0,0,-17/3.3.8:f83 ~2,4,3/1.4.1:cdd|72,4.6,10|7|jam|Plugs into your things and turns them off|Comes up near turrets
Shower caddy|blip|2|n|2@4|12.6.7:bde +-3,6,0/3.7.3:6c5 +1,6,0/3.5.3:f8b +4,6,0/2.6.2:fc4|92,2.8,8|5|slick|Dripping|Wet floor
Beanbag|gumdrop|0|-|2@6|16.5.16:63a 13.5.13:74b 7.3.7:63a|170,2,9|8||Full of little ones|It bursts. Everywhere
Room key|gnat|0|-|1@6|3.5.1:db4 6.6.1:db4|14,7.6,3|6|steal|After your scrap|Too small to be a problem. Then there are ten
Study buddy|medic|2|a|2@15|10.10.7:96b 9.8.8:eca 10.3.9:643 +0,6,4/8.6.1:fff|92,2.9,4|8|mend|Has notes. Shares them|Everybody near it gets better
Vacuum|blip|w|n|2@4|12.6.14:e44 3.12.3:445 +0,17,3/2.2.6:445|108,3.2,10|7|steal|Hoovers up your scrap|Get to the scrap first`,
  toys: `
Tin soldier|spotter|2|a|2@13|9.9.6:d33 7.6.6:eca 7.7.7:223 +0,8,3/3.3.1:fd4|96,2.6,22|7||Stands up straight and shoots straight|It salutes first
Jack|fuse|0|a|2@15|12.10.12:4ae +0,3,6/6.4.1:fd4 4.2.4:fff 6.5.6:fda 8.4.8:e44|60,4.4,50|6|pop|You know how this ends|Stand back when the music stops
Blocks|gumdrop|0|-|2@13|10.8.10:e44 8.8.8:4ae 6.6.6:fc4|156,2.2,10|6||Falls into smaller blocks|Aim at the bottom one
Wind-up mouse|skitter|w|-|2@4|8.6.12:aab ~3,6,3/4.4.1:f9b +5,3,0/4.1.1:fd4 +7,1,0/1.5.3:fd4|36,6.4,5|3|panic|Going until it stops|Faster when it’s hurt
Yo-yo|blip|0|n|2@7|4.14.14:e44 ~3,1,0/3.12.12:fc4 +0,14,0/1.12.1:fff|74,3.6,9|5|blink|Goes away and comes back|Wait for the string
Kite|saucer|0|-|2@8|12.12.1:f73 +0,2,0/8.8.2:fd4 +0,-7,0/1.8.1:fff +0,-9,0/5.2.1:4ae|64,6.2,7|5||Never lets go of the string|It dips before it shoots
Marbles|gnat|0|-|1@3|6.6.6:5ce!|17,7.4,3|5||A whole bag, tipped out|They all come at once
Teddy|blip|2|a|2@14|11.10.8:a74 +0,1,4/7.7.1:ec9 10.8.8:a74 ~4,17,0/4.4.3:a74|128,2.4,9|5|grow|Gets bigger the longer it’s cuddled|Don’t leave it till last
Rocking horse|ram|0|-|2@15|4.2.18:e44 5.4.14:c84 +0,9,6/5.9.5:c84 +0,8,8/2.7.3:fff|190,3.1,22|9||Rocks back, then doesn’t stop|Step to the side on the second rock
Spinning top|skitter|0|-|0@0|2.3.2:cdd 7.3.7:e44 14.3.14:fc4 9.3.9:4ae 2.4.2:cdd|52,5.8,8|7|thorns|Never stops|Touching it is a mistake
Puppet|blip|2|a|2@14|9.10.5:3a7 8.7.6:eca +0,22,0/12.1.1:a63 ~5,14,0/1.8.1:fff|76,3.3,8|8|faint|Somebody’s working the strings|You’ll see the strings first
Rubber duck|lobber|0|-|2@11|12.7.14:fd3 8.7.8:fd3 +0,9,6/5.2.4:f82|94,2.7,10|4||Squeaks before it throws|Listen
Dollhouse|warden|4|-|2@5|14.12.10:fbd 12.4.10:c46 6.3.8:c46 ~4,7,5/3.3.1:fe8!|170,1.9,8|10||Everybody shelters in it|Somebody’s home. Knock
Card castle|blip|0|-|2@4|12.6.5:fff 9.6.5:e44 6.6.5:fff 3.4.3:e44|44,2.6,6|3|split|One good breeze|Falls into more cards`,
  yard: `
Gnome|blip|2|a|2@8|9.6.8:36a 9.5.8:eca +0,5,4/8.5.2:fff 9.4.9:d33 5.4.5:d33 2.4.2:d33|82,3,9|2||Was here before the grass|The hat isn’t armor
Garden hose|gopher|0|-|2@8|12.3.12:3a5 11.3.11:4b6 +0,6,0/3.8.3:3a5 +0,12,4/4.4.6:db4|84,4.2,11|6|slick|Turned itself on|Follow the wet patch
Wheelbarrow|chewer|w|-|2@7|14.6.16:4a7 +0,9,0/10.3.12:643 ~5,4,-11/2.2.8:a63|118,3.4,20|7||Takes things away, starting with turrets|Tips forward first
Mower|ram|w|-|2@4|14.5.16:d33 7.4.9:334 ~4,5,-10/1.12.2:99a|230,3,28|10||Somebody left it running|It goes in stripes
Scarecrow|blip|2|a|2@17|9.11.5:a63 8.7.7:ec9 14.1.14:c93 8.4.8:c93|94,2.4,9|5|faint|Stands very still at night|It wasn’t that close before
Pumpkin|fuse|2|-|2@6|15.11.14:f82 4.3.4:4a3 +0,3,7/8.2.1:fd4!|76,4.2,55|5|pop|Carved by somebody unwell|Lights up before it goes
Sprinkler|saucer|0|-|1@4|5.7.5:4a7 14.2.3:cdd 3.2.3:cdd|72,5.6,8|6|slick|Covers more ground than you’d like|Goes round. Time it
Birdhouse|saucer|0|w|1@7|9.10.9:c84 12.3.11:a33 7.3.11:a33 +0,2,5/1.1.3:643|96,5,9|8|carry|Lets out something every minute|Shut the door for good
Raccoon in a bin|blip|2|n|2@17|12.12.12:99a +0,3,0/13.1.13:778 9.6.8:889 +0,14,4/8.3.1:223 13.2.13:99a|104,3.3,9|6|steal|Lives in there now. Wants your scrap|The lid stops one shot
Flamingo|skitter|2|-|2@19|8.6.11:f7a +0,5,5/3.12.3:f7a +0,15,6/5.4.7:f7a +0,16,11/2.2.3:222|50,5.2,8|4||One of about a thousand|They come in flocks on the hill
Weed|blip|0|n|2@12|3.6.3:4a3 14.3.4:5b4 4.3.14:5b4 9.6.9:fd3|58,2.8,6|4|grow|Gets bigger while you’re busy|Pull it early
Hedge|warden|4|-|2@8|17.14.9:3a5 13.4.7:4b6|190,1.8,8|9||Everybody hides behind it|Trim it from the back
Mailbox|lobber|2|-|2@10|4.8.4:a63 9.8.14:36a +5,12,-2/1.5.3:e33|88,2.6,12|5||Returns everything you send|The flag goes up first
Picnic ant|chewer|6|-|2@6|8.6.8:633 +0,1,-8/6.5.6:744 +0,1,-15/9.7.9:633 ~2,7,4/1.5.1:633|60,4.6,8|4||Carries things fifty times its size|Get the first one or they all know`,
  weather: `
Little cloud|saucer|0|-|2@4|15.6.10:dde 10.4.8:eef ~5,-3,0/1.3.1:6be|66,5,7|4|slick|Rains on one person at a time|Look up
Thunderhead|saucer|0|-|2@6|18.8.12:445 13.5.10:556 +0,-6,0/2.6.2:fe5!|140,4.4,14|11|jam|Turns off whatever you’ve built|Darkens just before
Snowman|frost|0|n|2@17|13.10.13:fff 10.7.10:fff 7.6.7:fff 9.1.9:223 6.4.6:223 +0,18,4/1.1.4:f82|140,2.3,12|4||Throws parts of itself|The hat’s holding it together
Icicle|spotter|s|-|2@14|3.5.3:bef 5.5.5:cef 7.5.7:def 9.4.9:fff|74,2.4,22|7||Drops from a height, usually on you|Shines before it does
Puffer|blip|0|a|2@7|14.5.13:e52 14.5.13:f63 12.4.11:e52 6.3.6:222|130,2.6,9|5||Won’t take the coat off|Bounces off. Aim for the zip
Dust devil|skitter|0|-|2@11|3.4.3:ca7 6.4.6:db8 9.4.9:ec9 13.4.13:da8|50,6,7|6|blink|Never quite where it was|Lead it, then lead it more
Sunburn|lobber|0|-|2@7|14.14.5:fb3! ~9,5,0/3.3.2:f82! +0,16,0/3.3.2:f82! +0,-4,0/3.3.2:f82!|90,2.7,15|8|thorns|Hot from here|Keep your distance
Black ice|gopher|0|-|2@2|18.2.16:345 12.1.10:8bd|70,4.4,14|7|faint|Not there until you’re on it|A shine on the ground
Umbrella thief|skitter|2|n|2@7|8.9.6:446 +0,8,0/1.9.1:cdd +0,17,0/16.2.16:d33 +0,19,0/9.2.9:d33|56,5.4,6|5|steal|Took somebody else’s|Takes scrap too
Fog bank|warden|0|-|2@7|19.6.14:bbd 16.5.12:ccd 11.3.9:dde|130,2.2,7|9|faint|You can’t see who’s in it|Shoot the middle
Hail|gnat|0|-|2@3|6.6.6:dff|19,7.6,4|7||Golf-ball sized. They always are|Get under something
Rainbow end|medic|0|-|2@4|4.3.8:e44 4.3.8:f93 4.3.8:fd4 4.3.8:4b5 4.3.8:4ae 4.3.8:85c|110,2.6,5|9|mend|There’s a pot of health in it|Everyone wants to stand near it
Wind chill|frost|0|w|2@9|8.9.6:9cf 7.6.6:def|88,3,10|3|blink|Feels closer than it is|It’s always minus something
Wet leaf|gnat|0|-|2@1|10.1.8:c62 6.1.5:e83|13,6.8,3|4|slick|Whole street’s covered in them|Slippery when beaten`,
  lake: `
Life ring|ram|0|-|2@11|14.4.4:e33 ~6,4,0/5.6.5:fff 14.4.4:e33|170,3.2,20|8||Rolls to the rescue. Not yours|Goes straight. You don’t have to
Anchor|chewer|0|c|2@14|14.3.4:445 3.12.3:556 9.2.3:445 5.4.2:667|170,2.6,26|9||Drags along and takes the garden with it|Hard to stop, easy to hear
Buoy|lobber|0|-|2@7|13.5.13:e33 9.5.9:fff 7.5.7:e33 3.4.3:fe5!|104,2.3,13|6||Bobs, then doesn’t|The light goes on before it throws
Pier post|blip|0|n|2@14|7.18.7:863 9.2.9:eee|130,1.9,9|4||Been standing in the lake for forty years|It doesn’t mind waiting
Snorkeler|gopher|2|a|2@13|8.9.6:36a 8.6.7:eca +0,13,4/8.4.1:fd4 +5,13,0/2.9.2:f73|78,4,9|5||Comes up for air right behind you|The snorkel gives it away
Lily pad|blip|0|-|2@4|16.2.16:3a5 5.3.5:fbd 3.2.3:fd4|64,3,6|4|mend|Very calm about all this|Don’t leave it alone
Tackle box|gumdrop|4|-|2@4|15.6.9:4a7 15.4.9:5b8 5.2.2:223|144,2.4,10|7||Opens up, and out they come|Forty little hooks
Bobber|gnat|0|-|2@2|6.3.6:fff 6.3.6:e33 1.4.1:e33|18,6.8,3|4||Something’s about to bite|When it dips, move
Canoe|ram|2|-|2@8|7.7.22:a63 +0,6,0/5.2.17:643|200,3,24|8||Two pairs of legs under it, probably|Can’t turn either
Lighthouse|spotter|4|-|1@20|11.6.11:fff 9.6.9:e33 8.6.8:fff 9.4.9:fe5! 7.3.7:e33|140,1.9,26|12||Finds you anywhere|Move when the beam’s gone past
Water balloon|fuse|2|-|2@6|11.10.11:4be 5.3.5:4be 3.2.3:39c|42,5,34|3|slick|Full|Let it break over there
Seaweed|blip|0|n|2@14|9.4.6:264 7.5.6:375 5.5.5:264 3.5.4:375|78,2.8,7|5|slick|Went for a walk|It’s always round your ankle
Oar|skitter|2|-|2@4|3.15.3:ca7 6.8.2:c33|44,5.6,7|4||One of eight. The others are coming|They all swing together
Ice shanty|boxer|w|-|1@8|15.14.13:a63 17.3.15:c33 9.3.15:c33 +4,5,7/4.8.1:643|270,2,18|10||Somebody’s in there with a heater|The door’s round the back`,
  lab: `
Beaker|lobber|2|-|2@6|12.5.12:7e6! 11.7.11:cef 13.1.13:fff|72,2.8,14|4||Don’t breathe that|It bubbles first
Microscope|spotter|4|-|1@15|11.3.12:334 3.10.4:cdd +0,10,4/5.7.5:334 +0,16,2/4.4.4:99a +0,8,5/3.2.3:5ef!|92,2.4,24|9||Has already seen you|Get closer than it can focus
Bunsen|blip|0|-|0@0|10.3.10:445 3.9.3:99a 5.4.5:4af! 3.4.3:fe8!|68,3.4,10|5|pop|Blue flame, bad mood|Turn it off from a distance
Petri dish|gumdrop|0|-|2@3|16.2.16:cef 13.2.13:6c5 +4,4,2/4.2.4:fd4 +-4,4,-3/5.2.5:f7a|128,2.6,8|7|grow|Something’s growing in it|Sooner is better
Magnet|chewer|2|-|2@5|14.6.5:d33 ~5,6,0/4.8.5:d33 ~5,13,0/4.3.5:dde|112,3.2,18|8|steal|Pulls the scrap right off the ground|Pick up fast
Robot arm|boxer|0|-|0@0|13.5.13:fb3 5.9.5:334 7.4.7:fb3 +0,16,5/4.4.9:fb3 ~2,15,11/1.5.3:556|240,1.8,22|11||Was very expensive|The elbow
Atom|saucer|0|-|2@5|7.7.7:e44! +0,3,0/18.1.3:5ce! +0,3,0/3.1.18:fd4! +0,-3,0/2.15.2:7e6!|100,6,11|10|split|Come on. You know what happens|Stand well back
Test tube|skitter|2|-|2@7|5.7.5:b5f! 5.6.5:cef 6.1.6:fff|34,6,6|3|slick|Broke out of the rack|They come in rows
Battery|medic|2|a|2@8|9.13.9:334 9.4.9:db4 4.2.4:cdd +0,7,5/3.5.1:fe5!|116,2.6,5|9|cheer|Charges everybody up|Unplug it first
Server rack|warden|w|-|0@0|12.22.10:223 +0,4,5/9.1.1:5f8! +0,8,5/9.1.1:5ce! +0,12,5/9.1.1:5f8! +0,16,5/9.1.1:f55!|210,1.9,10|12|jam|Takes your turrets offline|Warm at the back
Goggles|gnat|0|-|2@3|11.5.4:bef 13.2.3:334|20,7,3|5||Safety first|You’ll never see them all
Glitch|skitter|2|a|2@9|9.6.6:f3a +2,5,0/9.5.6:3ff +-1,10,0/9.6.6:ff3|62,4.8,8|8|blink|Isn’t loading properly|Shoot where it’s about to be
Lab rat|chewer|4|-|2@6|9.7.14:fff +0,5,9/6.5.5:fff ~3,10,8/3.3.1:fbc +0,2,-13/1.1.12:fbc|62,4.8,10|6|panic|Knows the maze better than you|Faster when cornered
Capacitor|fuse|2|-|2@7|10.12.10:36c 10.2.10:cdd ~2,-3,0/1.4.1:cdd|58,4.6,58|8|jam|Full, and about to not be|Don’t let it get to a turret`,
  space: `
Moon rock|blip|2|-|2@7|14.12.13:bbb +3,8,6/4.3.1:888 +-4,3,6/3.3.1:888|140,2,11|4||Lighter than it looks|Hops when you hit it
Satellite|saucer|0|-|1@4|7.8.7:fd4 ~10,2,0/12.6.1:36c +0,8,0/1.4.1:cdd +0,12,0/6.1.6:eee|92,5.6,10|7|cheer|Tells everybody where you are|Break the dish
Comet|ram|0|-|2@5|11.11.11:def! +0,2,-9/8.7.9:8cf +0,3,-17/5.5.8:58c|160,4,24|10||Back again in seventy-six years|Hear it, then step left
Black hole|chewer|0|-|0@0|18.2.18:a5f! +0,-4,0/10.10.10:113|150,2.6,24|13|steal|Everything ends up in it|Stay out of the ring
Ringed one|saucer|0|-|2@5|11.11.11:eb7 +0,4,0/20.2.20:c95|130,4.8,10|9||Very proud of the ring|Shoot over or under it
Moon boot|blip|0|-|2@13|10.4.16:eee 9.10.9:fff 10.3.10:e44|104,2.8,14|5||One small step, on your foot|Look for the shadow
Star|skitter|2|a|2@8|15.5.4:fd4 10.4.4:fd4 5.5.4:fd4 +0,-3,0/9.4.4:fd4|46,5.6,7|4|cheer|Everyone does better when it’s watching|It twinkles, then it charges
Alien abductee|blip|0|n|2@14|4.7.4:4ae 8.7.7:eca 8.3.8:643 +0,24,0/14.2.14:9e9!|88,3,8|6|faint|Doesn’t remember any of it|Wants to go home
Three eyes|blip|2|a|3@12|12.16.10:7c5 5.5.5:7c5|100,3,10|3||Sees you, sees you, and sees you|Sneaking doesn’t work
One eye|spotter|t|-|1@9|14.14.14:c5b 4.3.4:c5b|108,2.6,24|8||Only needs the one|Poke it
Spacewalker|blip|2|a|2@13|11.11.8:eef 13.12.12:fff +0,13,6/9.7.1:334 +0,2,-6/9.10.4:aab|120,2.8,9|7|blink|Low gravity|It jumps. Aim at where it lands
Eggs|gumdrop|0|-|0@0|9.12.9:8b6 +8,-2,3/7.9.7:7a5 +-7,-2,4/7.8.7:7a5|150,1.6,9|9||Don’t look inside|Too late
Ray gun|lobber|2|-|2@8|6.8.6:d33 7.6.12:cdd +0,9,10/4.4.7:5ce! +0,14,-2/2.4.6:d33|86,2.8,14|6||It fires itself|Hums on the way up
Probe|gnat|0|-|1@3|5.5.5:cdd ~5,1,0/1.6.1:99a|19,7,4|6||Just looking|Not just looking`,
  game: `
Foam finger|blip|2|-|2@6|13.12.4:d22 +-3,12,0/4.12.4:d22 +7,6,0/3.5.4:d22|92,2.9,9|2|cheer|Number one at something|It gets the others going
Whistle|skitter|2|-|2@5|11.7.7:cdd +7,5,0/6.3.5:cdd +-3,7,0/3.3.1:334|42,5.4,6|4|cheer|That’s a foul, apparently|Shut it up first
Goalie mask|blip|2|a|2@13|13.9.8:36a 11.10.9:fff +0,10,5/8.1.1:d22 +0,14,5/8.1.1:d22|150,2.2,10|7||Stops most things|Nobody’s watching the back
Pigskin|lobber|2|-|2@6|9.9.16:a52 +0,9,0/2.1.8:fff|76,3.4,13|5||Tight spiral|It leads you. Stop short
Golf cart|ram|w|-|2@5|14.5.18:fff ~6,5,0/1.10.12:cdd 15.1.18:4a7|220,3.4,24|9||Nobody’s driving|Beeps first. No, that’s it backing up
Bowling pin|gumdrop|2|-|2@15|9.10.9:fff 6.5.6:fff 5.1.5:d22 7.5.7:fff|126,2.7,9|6||There were ten|Knock over the front one
Shuttlecock|gnat|0|-|2@2|4.3.4:e44 8.4.8:fff 10.2.10:eee|15,7.8,3|4||Lighter than air, angrier than that|Changes direction halfway
Scoreboard|warden|2|-|0@0|20.11.4:223 +-5,4,2/6.4.1:f43! +5,4,2/6.4.1:f43! 20.2.5:556|180,2,9|10||Everybody plays better in front of it|Turn it off
Trophy|blip|2|-|2@9|9.4.9:643 4.3.4:db4 11.9.11:fd4 ~8,8,0/2.6.2:fd4|110,2.8,9|8|grow|The longer it’s up, the bigger its head|Beat it early
Medicine ball|ram|2|-|2@7|14.13.14:844 +0,6,0/15.1.15:db4|210,2.7,26|8||Heavier than it looks, and it looks heavy|Slow to turn
Jump rope|skitter|0|n|0@0|4.5.4:d33 ~7,1,0/2.2.2:4ae ~6,4,0/2.11.2:4ae +0,15,0/11.2.2:4ae|48,5.8,8|6|thorns|Never stops swinging|Wait for the gap
Cleat|chewer|0|-|2@8|8.6.17:222 +0,6,-3/8.5.9:333 ~3,-2,5/2.2.2:eee ~3,-2,-5/2.2.2:eee|96,3.8,22|6||Tears up the turf and the turrets|Hear the studs
Puck|gnat|0|-|2@1|10.3.10:223|20,8.4,5|7||Ninety miles an hour, flat|Jump
Referee|warden|2|a|2@15|10.4.6:fff 10.3.6:222 10.4.6:fff 7.6.6:eca 8.3.8:222|136,2.6,8|9||Stopped you for no reason|Protects the others. It’s in the rules`,
}
const hue = (h: string) =>
  parseInt(
    h
      .split("")
      .map((c) => c + c)
      .join(""),
    16,
  )
const shade = (n: number, k: number) => {
  const f = (s: number) => min(255, round(((n >> s) & 255) * k))
  return (f(16) << 16) | (f(8) << 8) | f(0)
}
const dark = 0x1a1433
type Box = { bit: Bit; stack: boolean }
const build = (
  legs: string,
  arms: string,
  eyes: string,
  shape: string,
): { limbs: Limb[]; tall: number; wide: number } => {
  const base =
      { "2": 0.62, "4": 0.32, "6": 0.34, "0": 0.12, s: 0.5, w: 0.3, t: 0.55 }[
        legs
      ] ?? 0.3,
    boxes: Box[] = []
  let y = base
  shape.split(" ").forEach((t) => {
    const lit = t.endsWith("!"),
      [size, c] = t.replace(/!$/, "").replace(/^.*\//, "").split(":"),
      [w, h, d] = size.split(".").map((v) => Number(v) / 10),
      ink = hue(c)
    if (/^[+~]/.test(t)) {
      const [x, up, z] = t
        .slice(1, t.indexOf("/"))
        .split(",")
        .map((v) => Number(v) / 10)
      ;(t[0] === "~" && x ? [x, -x] : [x]).forEach((q) =>
        boxes.push({
          bit: [q, base + up, z, w, h, d, ink, lit ? 1 : 0],
          stack: false,
        }),
      )
      return
    }
    boxes.push({ bit: [0, y, 0, w, h, d, ink, lit ? 0.9 : 0], stack: true })
    y += h
  })
  const stack = boxes.filter((b) => b.stack).map((b) => b.bit),
    first = stack[0],
    ink = first[6],
    top = max(...boxes.map((b) => b.bit[1] + b.bit[4])),
    wide = max(...stack.map((b) => max(b[3], b[5]))),
    [n, at] = eyes.split("@").map(Number),
    ey = base + at / 10,
    face =
      boxes
        .map((b) => b.bit)
        .filter((b) => !b[0] && ey >= b[1] - 0.01 && ey < b[1] + b[4] + 0.12)
        .sort((a, b) => b[2] + b[5] / 2 - a[2] - a[5] / 2)[0] ?? first,
    ez = face[2] + face[5] / 2,
    s = min(n === 1 ? 0.42 : 0.26, face[3] * (n === 1 ? 0.7 : 0.42)),
    gap = min(0.3, face[3] * 0.27),
    look: Bit[] = (
      n === 1
        ? [0]
        : n === 2
          ? [-gap, gap]
          : n === 3
            ? [-gap * 1.2, 0, gap * 1.2]
            : []
    ).flatMap((x): Bit[] => [
      [x, ey - s / 2, ez + 0.02, s, s, 0.05, 0xfff6e0, 0.8],
      [x + s * 0.08, ey - s * 0.3, ez + 0.05, s * 0.48, s * 0.58, 0.04, dark],
    ])
  // The top half turns its head. The rest is the body.
  const half = stack.length > 1 ? stack[stack.length - 1][1] : 99,
    up = (b: Bit) => b[1] >= half - 0.01
  const all = boxes.map((b) => b.bit),
    body = all.filter((b) => !up(b)),
    head = all.filter(up)
  ;(ey >= half ? head : body).push(...look)
  const L = shade(ink, 0.6),
    out: Limb[] = [
      { at: [0, base + 0.2, 0], bits: body.length ? body : head },
      { at: [0, body.length ? half : base, 0], bits: body.length ? head : [] },
    ]
  const mid =
      stack[min(stack.length - 1, arms === "-" ? 0 : Number(stack.length > 2))],
    ax = mid[3] / 2,
    ay = mid[1] + mid[4] * 0.75
  ;[-1, 1].forEach((k) => {
    const x = k * (ax + 0.1)
    out.push({
      at: [k * ax, ay, 0],
      bits:
        arms === "a"
          ? [
              [x, ay - 0.6, 0, 0.2, 0.62, 0.2, shade(ink, 0.78)],
              [x, ay - 0.74, 0.03, 0.27, 0.22, 0.27, 0xfff6e0],
            ]
          : arms === "n"
            ? [
                [x, ay - 0.62, 0, 0.09, 0.64, 0.09, dark],
                [x, ay - 0.74, 0.02, 0.2, 0.17, 0.2, 0xfff6e0],
              ]
            : arms === "c"
              ? [
                  [x, ay - 0.5, 0.12, 0.16, 0.52, 0.16, L],
                  [x, ay - 0.74, 0.3, 0.32, 0.3, 0.42, shade(ink, 1.2)],
                  [x, ay - 0.62, 0.52, 0.34, 0.06, 0.16, dark],
                ]
              : arms === "w"
                ? [
                    [k * (ax + 0.36), ay - 0.06, 0, 0.72, 0.07, 0.46, 0xeef4ff],
                    [
                      k * (ax + 0.72),
                      ay - 0.06,
                      -0.08,
                      0.3,
                      0.06,
                      0.3,
                      0xcfd8ea,
                    ],
                  ]
                : [],
    })
  })
  const fw = min(0.36, first[3] * 0.27),
    fd = first[5] * 0.32
  ;[-1, 1].forEach((k) => {
    const bits: Bit[] = []
    if (legs === "2")
      bits.push(
        [k * fw, 0.1, 0, 0.18, base - 0.08, 0.18, L],
        [k * fw, 0, 0.07, 0.27, 0.15, 0.38, shade(ink, 0.42)],
      )
    if (legs === "4")
      for (const z of [-fd, fd])
        bits.push([k * fw * 1.3, 0, z, 0.2, base + 0.04, 0.2, L])
    if (legs === "6")
      for (const z of [-fd * 1.5, 0, fd * 1.5])
        bits.push(
          [k * (first[3] / 2 + 0.16), 0.2, z, 0.36, 0.09, 0.1, L],
          [k * (first[3] / 2 + 0.34), 0, z, 0.1, 0.26, 0.1, L],
        )
    if (legs === "w")
      for (const z of [-fd * 1.2, fd * 1.2])
        bits.push(
          [k * first[3] * 0.44, 0, z, 0.16, 0.42, 0.28, dark],
          [k * first[3] * 0.44, 0.07, z, 0.16, 0.28, 0.42, dark],
          [k * first[3] * 0.46, 0.14, z, 0.18, 0.14, 0.14, 0xcfd8ea],
        )
    if (legs === "t")
      for (const z of [-0.26, 0, 0.26])
        bits.push(
          [k * 0.3, 0.12, z, 0.14, base, 0.14, L],
          [k * 0.42, 0, z * 1.4, 0.24, 0.13, 0.16, shade(ink, 0.8)],
        )
    if (legs === "s" && k > 0)
      for (let i = 0; i < 4; i++)
        bits.push([
          i % 2 ? 0.07 : -0.07,
          i * 0.13,
          0,
          0.34,
          0.06,
          0.34,
          0xcfd8ea,
        ])
    if (legs === "0" && k > 0)
      bits.push([
        0,
        0,
        0,
        first[3] * 0.6,
        0.06,
        first[5] * 0.6,
        shade(ink, 0.45),
      ])
    out.push({ at: [k * fw, base, 0], bits })
  })
  return { limbs: out, tall: top, wide }
}
const FAR: Partial<Record<Base, number>> = {
    lobber: 25,
    spotter: 42,
    saucer: 28,
    frost: 24,
  },
  HIGH: Partial<Record<Base, number>> = { saucer: 8.5, gnat: 2.2 },
  // How much worse one is than its health says.
  MORE: Partial<Record<Base, number>> = {
    lobber: 0.5,
    spotter: 1.1,
    saucer: 0.8,
    medic: 1.2,
    warden: 1.2,
    ram: 0.7,
    boxer: 0.5,
    gumdrop: 0.7,
    fuse: 0.6,
    skitter: 0.2,
  }
export const families = Object.keys(lists)
export const familyName: Record<string, string> = {
  kitchen: "Kitchen",
  desk: "Desk drawer",
  dorm: "Dorm room",
  toys: "Toy box",
  yard: "Back yard",
  weather: "Weather",
  lake: "Lakefront",
  lab: "Laboratory",
  space: "Outer space",
  game: "Game day",
}
export const familyOf: Record<string, string> = {}
export const strays = {} as Record<Stray, FoeSpec>
families.forEach((fam) =>
  lists[fam]
    .trim()
    .split("\n")
    .forEach((row) => {
      const [
          name,
          like,
          legs,
          arms,
          eyes,
          shape,
          nums,
          from,
          habit,
          role,
          tell,
        ] = row.split("|"),
        base = like as Base,
        [hp, speed, hurt] = nums.split(",").map(Number),
        id = ("x-" +
          name
            .toLowerCase()
            .replace(/[^a-z]+/g, "-")
            .replace(/^-|-$/g, "")) as Stray,
        { limbs, tall, wide } = build(legs, arms, eyes, shape),
        gnat = base === "gnat",
        big = base === "boxer" || base === "ram",
        size = gnat ? 0.75 : big ? 1.3 : base === "skitter" ? 0.85 : 1.05
      familyOf[id] = fam
      strays[id] = {
        name,
        like: base,
        hp,
        speed,
        hurt,
        size,
        wide: gnat ? 0.45 : min(1.5, max(0.55, (wide * size) / 2 + 0.08)),
        tall: tall * size,
        scrap: gnat ? 3 : round(8 + hp / 11),
        from: Number(from),
        odds: gnat ? 4 : 2,
        cost: gnat
          ? 0.5
          : round((0.35 + hp / 85 + (MORE[base] ?? 0.2)) * 10) / 10,
        far: FAR[base],
        high: HIGH[base],
        habit: (habit || undefined) as Habit | undefined,
        only: base === "frost" ? "snow" : undefined,
        plate: big ? 0.5 : undefined,
        weak: big
          ? {
              y: tall * size * 0.45,
              ahead: -wide * size * 0.45,
              r: 0.5,
              by: 2.4,
            }
          : undefined,
        ink: max(...[limbs[0].bits[0][6]]),
        limbs,
        role,
        tell,
      }
    }),
)
