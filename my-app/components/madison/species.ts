// Everybody who lives here, one to a line: name, where, when, how rare, how big,
// what they look like (see beasts.ts), and something true about them.
// Where: l lawn, w woods, s shore, o open water, r street, g flowers, n lamps
// after dark, a in the air, t on a trunk, h up high. When: S U F W for spring to
// winter or * for all year, then d or n if they keep hours.
export const birds = `
Canada goose|ls|*|1|0.62|goose k=876 u=dcb h=112 N=112 y=ffe w=765 t=112 b=112 P=fff|Mates for life, and holds a grudge for about as long.
Cackling goose|ls|FW|3|0.46|goose k=876 u=ba9 h=112 N=112 y=ffe w=765 t=112 b=112|A Canada goose, shrunk. It took until 2004 for anyone to agree it was its own bird.
Snow goose|ls|SF|3|0.58|goose k=fff u=fff h=fff N=fff w=fff K=223 b=e79 l=e79|Flies over by the thousand and lands by accident.
Mallard|osl|*|1|0.6|duck k=a98 u=ccb h=264 N=264 n=fff i=632 w=987 p=36c t=eee b=dc4 l=f83|The quack everybody does an impression of is only the hens.
Wood duck|osw|SUF|2|0.56|duck k=435 u=dcb h=253 N=632 y=fff x=364 n=fff w=346 p=46a b=e54 l=dc4 e=e33|Ducklings jump from the nest at one day old. It can be fifty feet up.
Northern shoveler|o|SF|3|0.56|duck k=fff u=a53 h=253 N=253 w=9bd b=223 l=f83 e=fd4|That bill has about 110 little combs in it for straining soup.
Gadwall|o|SFW|2|0.55|duck k=887 u=ddc h=a98 N=a98 w=776 p=fff t=223 b=445|Steals food from coots, right off the surface.
American wigeon|ol|SF|3|0.54|duck k=b87 u=eee h=ba9 c=ffe m=364 w=998 p=fff b=9bd Q=223|Used to be called the baldpate.
Northern pintail|o|SF|3|0.6|duck k=998 u=fff h=643 N=fff w=887 t=223 T=2.2 b=79a|Can fly 1,800 miles without stopping.
Green-winged teal|os|SF|3|0.44|duck k=998 u=dcb h=843 m=364 w=887 p=4a5 b=334|The smallest dabbling duck there is.
Blue-winged teal|os|SUF|2|0.46|duck k=865 u=ca8 h=567 y=fff w=754 p=9ce b=334|Last to turn up in spring and first to leave.
Canvasback|o|SF|4|0.6|duck k=eee u=fff h=732 N=732 i=223 w=eee t=223 b=223 e=e33|Its Latin name comes from wild celery, which it dives for.
Redhead|o|SF|3|0.56|duck k=998 u=ccc h=b43 N=b43 n=223 w=887 t=223 b=8ac Q=223 e=fd4|Lays eggs in other ducks’ nests and gets on with its day.
Ring-necked duck|o|SF|2|0.5|duck k=223 u=ccc h=324 N=324 x=324 w=223 b=79a r=ccc e=fd4|The ring is on its neck and almost nobody has ever seen it.
Lesser scaup|o|SFW|2|0.5|duck k=aaa u=eee h=324 N=324 w=bbb t=223 b=9bd e=fd4|Known to everyone who hunts them as a bluebill.
Bufflehead|o|SFW|2|0.4|duck k=223 u=fff h=324 y=fff x=fff w=fff K=223 b=79a l=f9a|Nests in holes made by flickers. It is exactly that small.
Common goldeneye|o|FWS|2|0.5|duck k=223 u=fff h=253 O=fff w=fff K=223 b=223 e=fd4 l=f83|Its wings whistle. You hear it before you see it.
Hooded merganser|os|SFW|3|0.48|diver k=223 u=fff h=112 x=fff y=fff w=754 b=223 e=fd4|Raises the crest, lowers the crest. It’s a whole conversation.
Common merganser|o|FW|2|0.66|diver k=223 u=fed h=253 w=fff K=223 b=d43 Q=223 l=f64|Has teeth, more or less. It’s for holding fish.
Red-breasted merganser|o|SF|3|0.62|diver k=223 u=ccc h=253 x=253 N=fff n=a53 w=fff K=223 b=d43 l=f64|Been clocked at a hundred miles an hour.
Ruddy duck|o|SUF|3|0.42|duck k=a43 u=ccb h=223 y=fff c=223 w=843 t=223 b=5ad|The bill goes sky blue in spring to impress someone.
Tundra swan|o|FS|4|0.66|swan k=fff u=fff h=fff b=223 l=223|Thousands stop on Lake Mendota in November, on the way to the Atlantic.
Trumpeter swan|o|*|4|0.74|swan k=fff u=fff h=fff b=112 l=112 Q=112|Gone from Wisconsin for a century. Brought back from eggs flown in from Alaska.
American coot|os|SUF|1|0.46|rail k=445 u=556 h=223 b=fff l=bb6 e=e33 c=223|Not a duck. Very sensitive about it.
Common loon|o|SF|4|0.7|diver k=223 u=fff h=112 N=112 n=fff o=fff b=112 e=e33|Its bones are solid, which is why it sits so low in the water.
Pied-billed grebe|os|SUF|2|0.42|diver k=765 u=cba h=765 i=223 b=ddd Q=223|Sinks straight down like a submarine when annoyed.
Horned grebe|o|SF|3|0.42|diver k=445 u=a53 h=223 N=a53 x=fc5 m=fc5 b=334 e=e33|Eats its own feathers. Nobody is quite sure why.
American white pelican|oa|SUF|4|0.7|pelican k=fff u=fff h=fff w=fff K=223 b=fa4 i=fc6 l=fa4|Nine feet across. Fishes in teams.
Double-crested cormorant|oh|SUF|2|0.64|diver k=334 u=334 h=223 N=223 w=445 i=fa3 b=876 e=3cb|Holds its wings out to dry because they aren’t waterproof.
Great blue heron|s|SUF|2|0.9|heron k=79a u=bbc h=fff c=223 N=bbc Z=223 w=68a b=dc4 l=765|Four feet tall and about six pounds.
Great egret|s|SUF|3|0.82|heron k=fff u=fff h=fff N=fff w=fff b=fc4 l=223|Nearly wiped out for hats.
Green heron|sw|SUF|3|0.48|heron k=364 u=a65 h=253 N=843 w=475 b=334 l=dc4|Drops bait on the water and waits. It’s one of the few birds that uses tools.
Black-crowned night heron|sh|SUFn|3|0.56|heron k=334 u=ddd h=ddd c=223 N=ddd w=998 b=223 l=dc4 e=e33 Z=fff|Clocks on when the other herons clock off.
American bittern|s|SUF|4|0.6|heron k=a75 u=dcb h=a75 N=ca8 s=754 w=865 b=ba6 l=9a5|Points its beak at the sky and becomes a reed. Sways if there’s wind.
Sandhill crane|ls|SUF|2|1|crane k=998 u=aaa h=999 c=c33 y=fff N=999 w=887 b=334 l=334|Aldo Leopold wrote an essay about its return to Wisconsin marshes. It read it, probably.
Whooping crane|ls|SF|5|1.12|crane k=fff u=fff h=fff c=c33 N=fff w=fff K=112 b=ba6 l=223|Fewer than a thousand left. Wisconsin birds learned the way south behind a tiny plane.
Killdeer|lr|SUF|1|0.42|shore k=976 u=fff h=976 n=223 y=fff m=223 w=865 P=f93 b=223 l=da9|Fakes a broken wing to lead you away. It’s very convincing.
Spotted sandpiper|s|SUF|2|0.36|shore k=976 u=fff h=976 o=432 w=865 b=e95 l=da8|Can’t stop bobbing its back end. Nobody knows why.
Greater yellowlegs|s|SF|3|0.5|shore k=887 u=eee h=998 s=554 w=776 b=334 l=fc3|The name covers it.
American woodcock|w|SFn|4|0.44|snipe k=975 u=da7 h=ca7 c=432 w=754 b=ca8|Walks like it’s listening to something funky.
Wilson’s snipe|s|SF|4|0.42|snipe k=765 u=eed h=ba8 c=432 C=dc9 s=543 w=654 b=876|Real. The hunt isn’t.
Sora|s|SUF|4|0.36|rail k=865 u=99a h=998 m=223 w=754 b=fc4 l=9a5|Thin as a rail. That’s where the saying comes from, nearly.
Virginia rail|s|SUF|4|0.36|rail k=754 u=b64 h=889 w=843 b=d53 l=a65|Has flexible bones for slipping between reeds.
Ring-billed gull|sorl|*|1|0.58|gull k=bbb u=fff h=fff w=aab K=223 b=fc4 Q=223 l=dc4 e=fd4|Prefers parking lots to the sea, which it has mostly never seen.
Herring gull|so|FWS|2|0.72|gull k=aab u=fff h=fff w=99a K=223 b=fc4 Q=d43 l=e9a e=fd4|Pecks at the red dot on its parents’ beak to be fed.
Caspian tern|oa|SUF|3|0.6|tern k=ccc u=fff h=fff c=223 w=bbb b=e43 l=223|The biggest tern in the world.
Forster’s tern|oa|SUF|3|0.46|tern k=ccc u=fff h=fff c=223 w=ddd T=1.5 F b=f73 Q=223 l=f73|Hovers, folds up, drops.
Red-tailed hawk|ahl|*|1|0.8|hawk k=754 u=fed h=754 s=643 w=643 t=c53 b=334 l=fc4|The scream in every movie with a bald eagle in it is this one.
Cooper’s hawk|hwt|*|2|0.62|hawk k=678 u=fed h=567 c=445 s=b64 w=567 r=445 T=1.5 b=334 l=fc4 e=e53|Built to chase songbirds through trees. Bird feeders are a drive-through.
Sharp-shinned hawk|hw|SF|3|0.48|hawk k=678 u=fed h=567 s=b64 w=567 T=1.4 b=334 l=fc4 e=e53|Weighs about as much as a baseball.
Broad-winged hawk|a|SF|3|0.62|hawk k=754 u=ecb h=754 s=a65 w=643 q=fff t=223 b=334 l=fc4|Goes to South America in swirling flocks called kettles.
Bald eagle|ah|*|3|1.05|hawk k=432 u=432 h=fff w=321 t=fff b=fc3 l=fc3 e=fd4|Winters on the open water by the dam, looking unimpressed.
Osprey|ahs|SUF|3|0.86|hawk k=543 u=fff h=fff m=432 w=432 b=223 l=bbb e=fd4|Turns every fish to face forward before carrying it home.
American kestrel|hl|*|3|0.44|hawk k=c64 u=fdb h=79a y=fff m=223 s=432 w=68a t=c64 q=223 b=445 l=fc4|North America’s smallest falcon. Can see ultraviolet, including vole trails.
Peregrine falcon|ah|*|4|0.68|hawk k=567 u=fed h=334 y=fff s=445 w=456 b=79a l=fc4|Fastest animal alive: over 200 miles an hour, straight down.
Merlin|h|FWS|4|0.46|hawk k=567 u=ecb h=678 s=643 w=456 q=223 b=79a l=fc4|Bothers much larger birds for fun.
Northern harrier|al|SF|3|0.72|hawk k=99a u=eee h=99a w=889 K=223 P=fff T=1.4 b=334 l=fc4 e=fd4|Has a face like an owl and hunts by ear.
Turkey vulture|a|SUF|2|0.92|hawk k=432 u=432 h=d54 w=321 K=876 b=fed l=e9a|Smells lunch from a mile off. Defends itself by throwing up.
Barred owl|wh|*n|3|0.74|owl k=865 u=ecb y=ca9 s=754 w=754 b=dc6 e=321|Who cooks for you? Who cooks for you all? That’s what it says.
Great horned owl|wh|*n|3|0.84|owl k=865 u=ca8 y=c85 x=543 s=643 w=754 b=334 e=fc3|Will eat a skunk. Doesn’t mind.
Eastern screech owl|wt|*n|3|0.44|owl k=a53 u=eca y=c75 x=843 s=632 w=943 b=9a7 e=fd4|Doesn’t screech. It whinnies.
Snowy owl|lh|Wd|5|0.86|owl k=fff u=fff y=fff o=556 w=fff r=667 b=334 e=fd3|Comes south some winters and sits at airports, because they look like home.
Northern saw-whet owl|w|FWn|5|0.38|owl k=864 u=fed y=dcb s=a53 w=754 b=334 e=fd3|Eight inches tall. Sounds like somebody sharpening a saw.
Short-eared owl|l|FW|5|0.6|owl k=b96 u=fdb y=dc9 s=754 w=975 b=334 e=fd3|Hunts over open ground at dusk, flying like a moth.
Long-eared owl|w|FWn|5|0.58|owl k=764 u=ca8 y=d85 x=432 s=543 w=653 b=334 e=fa3|Spends winters shoulder to shoulder in one pine.
Wild turkey|lwr|*|1|0.86|fowl k=543 u=643 h=79b N=89b w=765 V=ca8 W=c33 b=dc8 l=c76|Walks through University Heights as if it holds the deed.
Ring-necked pheasant|l|*|3|0.78|fowl k=b53 u=843 h=253 m=d33 n=fff w=ca6 t=ba7 T=1.9 b=eda l=998|Brought from China in the 1800s. Stayed for the corn.
Rock pigeon|rh|*|1|0.5|dove k=99a u=889 h=445 N=465 w=aab r=334 t=667 b=445 l=e65 e=f83|Can find its way home from hundreds of miles off.
Mourning dove|rlh|*|1|0.48|dove k=ba8 u=dba h=ca9 o=432 w=a98 T=1.4 q=fff b=334 l=e78|Wisconsin’s official symbol of peace, since 1971.
Downy woodpecker|tw|*|1|0.44|wood k=223 u=fff h=223 m=fff y=fff C=c33 w=223 o1 r=fff b=334 l=889 T=0.8|The smallest one here, and at every feeder.
Hairy woodpecker|tw|*|2|0.56|wood k=223 u=fff h=223 m=fff y=fff C=c33 w=223 r=fff b=334 l=889|A downy with a longer bill and the same tailor.
Red-bellied woodpecker|tw|*|1|0.54|wood k=445 u=dcb h=dcb c=d43 w=445 r=fff b=334 l=889|The red part is on its head. Take it up with whoever named it.
Red-headed woodpecker|tw|SUF|4|0.54|wood k=223 u=fff h=c22 N=c22 w=fff K=223 P=fff b=79a l=889|Hides acorns under roof shingles and remembers all of them.
Pileated woodpecker|tw|*|3|0.8|wood k=223 u=334 h=223 m=fff y=fff x=d32 w=223 b=778 l=445|Chops rectangles into dead trees looking for ants.
Northern flicker|tl|SUF|2|0.6|wood k=a86 u=ecb h=ba9 o=223 n=223 C=c33 y=ca9 w=975 r=432 P=fff t=223 b=334|A woodpecker that eats ants off the lawn.
Yellow-bellied sapsucker|t|SF|3|0.5|wood k=445 u=fea h=223 c=c33 m=fff i=c33 w=223 p=fff b=334|Drills neat rows of holes and comes back when they’ve filled up.
Ruby-throated hummingbird|g|SU|3|0.42|hum k=4a6 u=eee h=4a6 i=c25 w=776 t=354 b=223|Weighs the same as a penny. Crosses the Gulf of Mexico in one go.
Belted kingfisher|s|SUF|2|0.58|king k=57a u=fff h=57a x=57a n=57a N=fff w=469 b=334 l=445|Rattles the whole length of the shore, both ways.
Chimney swift|a|SU|2|0.42|swallow k=554 u=776 h=554 w=443 b=223 T=0.4|Can’t perch. It clings to the inside of chimneys, and otherwise it’s flying.
Common nighthawk|ar|SUn|4|0.54|swallow k=765 u=a98 h=765 i=fff w=654 r=fff q=fff b=223|Not a hawk. Nests on flat gravel roofs downtown.
Tree swallow|as|SU|1|0.42|swallow k=35a u=fff h=35a w=246 b=223|Will fight another swallow in midair over one feather.
Barn swallow|as|SU|1|0.44|swallow k=35a u=ea6 h=35a i=b43 w=246 F T=1.4 b=223|Eats about 60 insects an hour, all day.
Purple martin|ah|SU|2|0.5|swallow k=436 u=436 h=436 w=325 F b=223|East of the Rockies it nests almost entirely in houses people put up.
Cliff swallow|as|SU|2|0.42|swallow k=35a u=fed h=35a C=fdb i=843 P=da6 w=246 b=223|Builds with about a thousand mouthfuls of mud.
American robin|lw|*|1|0.5|thrush k=665 u=c53 h=334 e=fff i=fff w=554 t=334 b=fc4 l=765|Wisconsin’s state bird. Schoolchildren voted for it in 1926.
Eastern bluebird|l|SUF|2|0.46|song k=47c u=fff h=47c i=c64 n=c64 w=36b b=223|Came back because people put up boxes for it.
Wood thrush|w|SU|3|0.48|thrush k=a64 u=fff h=b64 e=fff o=432 w=975 b=876 l=e9a|Sings two notes at once. It has two voice boxes.
Hermit thrush|w|SF|3|0.44|thrush k=876 u=fff h=876 e=fff o=543 w=876 t=b64 b=765 l=da8|Lifts its tail slowly, as if remembering something.
Gray catbird|wg|SUF|2|0.46|thrush k=667 u=778 h=667 c=223 w=556 t=334 P=843 b=223|Mews. Fools cats, sometimes.
Brown thrasher|wg|SU|3|0.54|thrush k=b64 u=fed h=b64 s=543 e=fd4 w=a53 r=fff T=1.5 b=445|Knows more than a thousand songs and does each one twice.
Cedar waxwing|wg|*|2|0.44|song k=b97 u=ed9 h=b97 x=b97 m=112 w=889 q=fd3 p=d33 p1 b=223|Passes a berry down the row, bird to bird, until somebody eats it.
Bohemian waxwing|w|W|5|0.5|song k=99a u=aaa h=b97 x=b97 m=112 i=112 w=889 q=fd3 r=fff b=223|Wanders south some winters after mountain ash berries.
Blue jay|wlh|*|1|0.56|thrush k=58c u=dde h=58c x=58c y=eef n=223 w=47b r=fff q=fff b=223 l=334|Does a very good hawk, to clear the feeder.
American crow|lrh|*|1|0.72|crow k=223 u=223 h=223 w=112 b=112 l=112|Remembers faces for years. Be nice.
Common raven|ah|*|4|0.9|crow k=223 u=223 h=223 i=334 w=112 b=112 l=112 T=1.2|Has been filmed sliding down snowy roofs on its back.
Black-capped chickadee|wgt|*|1|0.4|song k=998 u=fed h=fff c=112 i=112 w=778 b=223 T=1.1|The more dees on the end, the worse the danger.
Tufted titmouse|wt|*|2|0.44|song k=99a u=fff h=99a x=99a P=da8 w=889 b=223|Pulls hair out of sleeping raccoons for its nest.
White-breasted nuthatch|t|*|1|0.42|wood k=79a u=fff h=fff c=112 w=68a P=b75 T=0.5 b=334 l=445|Walks down trees headfirst to find what everyone else missed.
Red-breasted nuthatch|t|FWS|2|0.36|wood k=79a u=d85 h=fff c=112 m=112 w=68a T=0.5 b=334 l=445|Sounds like a very small tin horn.
Brown creeper|t|FWS|3|0.36|wood k=865 u=fff h=865 e=fff s=ca8 w=754 b=865 D|Goes up in a spiral, flies to the bottom of the next one, goes up.
House wren|wg|SU|1|0.36|song k=865 u=cb9 h=865 w=754 r=543 b=765 T=0.7|Sings about 600 times an hour. It weighs two nickels.
Carolina wren|wg|*|3|0.4|song k=b64 u=ec9 h=b64 m=fff w=a53 r=543 b=876 D|One bird, one pound of noise.
Golden-crowned kinglet|w|FWS|3|0.32|song k=8a6 u=eed h=8a6 c=fd3 m=223 w=665 r=fff b=223|Stays alive at forty below by huddling.
Ruby-crowned kinglet|w|SF|3|0.32|song k=8a6 u=dda h=8a6 C=d32 e=fff w=665 r=fff b=223|Only shows you the ruby when it’s cross.
Eastern phoebe|sw|SU|2|0.42|song k=776 u=eed h=554 w=665 b=223|Audubon said he tied silver thread to one’s leg, to see if it came back. It did.
Eastern kingbird|lh|SU|2|0.46|song k=445 u=fff h=223 w=556 t=223 q=fff b=223|Its Latin name is Tyrannus tyrannus, and it chases hawks.
Great crested flycatcher|w|SU|3|0.48|song k=876 u=fe8 h=876 x=876 i=aab w=754 t=b64 b=334|Hangs a snakeskin outside its nest. Plastic wrap will do.
Red-eyed vireo|w|SU|2|0.4|song k=8a6 u=fff h=889 m=334 e=d33 w=7a5 b=667|Holds the record: 22,197 songs in one day.
Northern cardinal|wlg|*|1|0.48|finch k=c23 u=d43 h=d33 x=d33 i=112 w=b23 T=1.4 b=f73|Fights its own reflection, sometimes for weeks.
Rose-breasted grosbeak|w|SU|3|0.48|finch k=223 u=fff h=223 n=d24 O=d24 w=223 r=fff p=fff b=fed|Sings like a robin that took lessons.
Indigo bunting|lg|SU|3|0.4|finch k=36c u=36c h=35b w=247 b=99a|Has no blue in it at all. It’s a trick of the light.
Dickcissel|l|SU|4|0.42|finch k=a86 u=fe8 h=99a i=fff O=112 p=a53 w=865 b=79a|Says its own name, over and over.
American goldfinch|lg|*|1|0.38|finch k=fd3 u=fe5 h=fd3 C=112 w=112 r=fff t=112 b=f95 l=da8|Waits for the thistles before it nests. Strictly vegetarian.
House finch|rl|*|1|0.4|finch k=987 u=edc h=d44 n=d44 s=765 w=876 r=ca9 b=876|All of them out east come from cage birds let go on Long Island in 1940.
Purple finch|w|FWS|3|0.42|finch k=a56 u=eaa h=c45 n=c45 w=865 b=876|Described as a sparrow dipped in raspberry juice.
Pine siskin|wg|FW|3|0.36|finch k=987 u=edc h=987 s=654 w=665 r=fd4 b=876|Can triple its heartbeat to get through a cold night.
Common redpoll|wl|W|4|0.36|finch k=a98 u=fff h=a98 C=d24 i=112 n=e79 s=765 w=876 r=fff b=fc4|Tunnels into the snow to sleep.
Red crossbill|w|FW|5|0.44|finch k=b43 u=c54 h=b43 w=543 b=445 Q=223 D|Its bill crosses at the tips, for opening pine cones.
Evening grosbeak|w|W|5|0.52|finch k=da3 u=fc3 h=754 C=fd3 w=112 p=fff t=112 b=eda|Shows up in a flock, empties the feeder, leaves.
Pine grosbeak|w|W|5|0.54|finch k=d56 u=c78 h=d56 w=445 r=fff b=334|So calm in the north that people used to pick them up.
Snow bunting|ls|W|4|0.4|finch k=fff u=fff h=fed y=da7 w=fff K=223 t=223 b=fb5|Blows across the frozen lake like something spilled.
Dark-eyed junco|lw|FWS|1|0.4|finch k=556 u=fff h=445 n=556 w=445 q=fff b=fba|Known as a snowbird. Arrives with it, leaves with it.
House sparrow|r|*|1|0.4|finch k=a75 u=ccb h=998 y=ddd i=112 c=887 w=975 r=fff b=334|Eats fries. Has lived with people for ten thousand years.
Song sparrow|lgs|*|1|0.4|finch k=a86 u=eee h=a86 s=754 O=643 w=975 b=998|Learns the neighbors’ songs and sings them back at them.
White-throated sparrow|wl|SF|1|0.42|finch k=a75 u=ccc h=223 c=fff m=fd4 i=fff w=975 r=fff b=79a|Oh sweet Canada, Canada, Canada.
White-crowned sparrow|lg|SF|2|0.42|finch k=a98 u=ccc h=fff c=112 C=fff w=975 r=fff b=f95|Can stay awake for two weeks while migrating.
Chipping sparrow|lr|SUF|1|0.36|finch k=a86 u=ccc h=b53 m=112 y=ddd w=975 b=223|Lines its nest with hair. Yours, if you leave a brush out.
Fox sparrow|w|SF|3|0.46|finch k=a65 u=fff h=99a s=b43 O=b43 w=a53 t=b43 b=ca6|Kicks leaves backward with both feet at once.
Eastern towhee|w|SUF|3|0.46|finch k=223 u=fff h=112 n=112 P=c53 s=c53 w=223 r=fff q=fff b=223 e=d33|Drink your tea, it says.
Baltimore oriole|wg|SU|2|0.46|thrush k=f83 u=f94 h=112 N=112 w=112 r=fff p=f83 t=f83 b=79a|Weaves a hanging sock out of grapevine. Likes orange halves.
Orchard oriole|wg|SU|4|0.42|thrush k=a42 u=b43 h=112 n=112 w=223 r=fff b=79a|Gone again by the middle of July.
Scarlet tanager|w|SU|4|0.46|finch k=d22 u=d22 h=d22 w=112 t=112 b=bb9|Somehow impossible to see, right up until it isn’t.
Red-winged blackbird|sl|SUF|1|0.48|thrush k=223 u=223 h=223 w=223 p=e33 p1 r1 r=fd4 b=112|Will land on your head if its nest is near. Wear a hat.
Yellow-headed blackbird|s|SU|5|0.52|thrush k=223 u=223 h=fc3 n=fc3 m=112 w=223 p=fff b=112|Sounds like a gate.
Common grackle|lr|SUF|1|0.56|thrush k=335 u=436 h=347 e=fd4 w=334 T=1.4 b=223|Lets ants crawl over it. Something about the itching.
European starling|rlh|*|1|0.46|thrush k=335 u=335 h=346 o=dcb w=443 T=0.6 b=fd4 l=c76|All of them descend from about a hundred let go in Central Park.
Brown-headed cowbird|l|SUF|2|0.42|finch k=223 u=223 h=643 w=223 b=334|Has never built a nest. Uses everybody else’s.
Bobolink|l|SU|4|0.42|finch k=223 u=112 h=112 c=ed9 P=fff w=223 p=fff b=223|Goes to Argentina and back every year, on purpose.
Eastern meadowlark|l|SU|4|0.5|thrush k=a86 u=fd4 h=a86 m=543 O=112 w=975 T=0.6 b=99a|Spring of the year, it whistles, from a fence.
Yellow warbler|wgs|SU|2|0.36|song k=dc4 u=fe4 h=fe4 s=b53 w=bb4 b=334|If a cowbird leaves an egg, it builds a new floor over it.
Yellow-rumped warbler|w|SF|1|0.38|song k=678 u=fff h=678 C=fd3 i=fff n=112 P=fd3 w=556 r=fff b=112|Birders call it butterbutt. It hasn’t been consulted.
American redstart|w|SU|3|0.36|song k=112 u=fff h=112 n=f83 w=112 p=f83 t=f83 q=112 b=112|Flashes its tail to startle bugs into the open.
Black-and-white warbler|t|SF|3|0.36|wood k=223 u=fff h=223 m=fff s=112 w=223 r=fff T=0.8 b=223|Climbs like a nuthatch, dressed like a crosswalk.
Common yellowthroat|sg|SU|2|0.36|song k=8a5 u=fe5 h=8a5 m=112 c=ccb i=fe4 w=7a4 b=112|Witchity, witchity, witchity. In a mask.
Blackburnian warbler|w|SF|4|0.36|song k=112 u=fff h=f83 c=112 m=112 i=f73 s=112 w=223 r=fff b=112|Its throat looks lit from inside.
Magnolia warbler|w|SF|3|0.36|song k=334 u=fe4 h=678 m=112 s=112 n=112 w=445 r=fff q=112 b=112|Named for the tree somebody shot one out of. It prefers spruce.
Chestnut-sided warbler|wg|SU|3|0.36|song k=887 u=fff h=fff c=fd3 m=112 n=a43 w=665 r=fd4 b=112|Pleased, pleased, pleased to meetcha.
Black-throated green warbler|w|SF|3|0.36|song k=7a5 u=fff h=fd3 i=112 n=112 s=112 w=667 r=fff b=112|One was counted singing 466 songs in an hour.
Black-throated blue warbler|w|SF|4|0.36|song k=36a u=fff h=36a m=112 i=112 w=258 p=fff b=112|Husband and wife look so different they were once named as two birds.
Prothonotary warbler|sw|SU|5|0.38|song k=8a5 u=fc3 h=fc3 w=79a b=112|Its name helped convict a spy in 1948.
Ovenbird|w|SU|3|0.4|thrush k=8a6 u=fff h=8a6 C=e84 e=fff o=112 w=7a5 b=ca9 l=e9a|Builds a little domed oven and walks in the side.
Palm warbler|lw|SF|2|0.38|song k=998 u=fe6 h=a53 e=fff s=a64 w=887 b=223|Never stops wagging. Never seen near a palm up here.
Cape May warbler|w|SF|4|0.36|song k=8a5 u=fe4 h=fe4 c=112 y=c64 s=112 w=665 p=fff b=112|Has a curled, feathery tongue for drinking nectar.
Horned lark|l|FWS|3|0.42|song k=b97 u=fff h=fd6 x=112 m=112 n=112 w=a86 b=445|The horns are feathers. It’s trying its best.
Northern shrike|lh|W|5|0.48|thrush k=aab u=fff h=aab m=112 w=112 p=fff t=112 q=fff b=223|A songbird that keeps a larder of mice on thorns.
`
export const mammals = `
Gray squirrel|lwt|*|1|0.66|squirrel k=998 u=fff t=aaa q=ddd l=876|Pretends to bury nuts when somebody’s watching.
Black squirrel|lwt|*|3|0.66|squirrel k=334 u=445 t=223 q=445 l=223|A gray squirrel with a dominant gene and better outfits.
White squirrel|lwt|*|5|0.66|squirrel k=fff u=fff t=fff q=fff l=edc i=fcc b=f9a|One in a great many. People bring it better nuts.
Fox squirrel|lwt|*|1|0.76|squirrel k=a75 u=e94 t=b64 q=e94 l=c74|The biggest tree squirrel on the continent. Acts like it.
Red squirrel|tw|*|2|0.52|squirrel k=b54 u=fff t=a43 q=c64 l=b54|Weighs half a pound and shouts at everyone.
Southern flying squirrel|t|*n|4|0.44|squirrel k=a98 u=fff t=a98 q=ba9 e=fff|Can’t fly. Can fall 200 feet sideways.
Eastern chipmunk|wlg|SUF|1|0.54|chip k=b75 u=fed s=432 C=fed t=865|Can fit about thirty beechnuts in its cheeks.
Thirteen-lined ground squirrel|l|SU|2|0.52|chip k=a86 u=ed9 s=432 o=fea t=a86|The original Golden Gopher. Minnesota’s, technically.
Woodchuck|lg|SUF|2|0.84|hog k=865 u=a86 h=754 l=432 t=543|Sun Prairie’s Jimmy bit the mayor’s ear on Groundhog Day in 2015.
Beaver|sow|*|3|0.92|beaver k=754 u=865 h=865 i=ca8|Its front teeth are orange because there’s iron in them.
Muskrat|so|*|2|0.6|beaver k=754 u=a86 h=754 t=223|Can swim backward. Doesn’t say why.
White-footed mouse|w|*n|1|0.4|mouse k=a86 u=fff a=da9 l=fff|Drums its feet on dry leaves when it’s nervous.
Meadow vole|l|*|2|0.38|mouse k=765 u=998 a=765 t=765|Lunch, for nearly everyone else on this list.
Short-tailed shrew|w|*|3|0.36|mole k=556 u=667 h=556|Venomous, blind as a boot, and always hungry.
Eastern mole|lg|*|2|0.44|mole k=665 u=776 h=665 i=eab l=eab|Can dig fifteen feet of tunnel in an hour.
Star-nosed mole|s|*|5|0.44|mole k=334 u=445 h=334 i=f79 l=ca9 b=f58|The fastest eater on record: about a fifth of a second a bug.
Eastern cottontail|lwg|*|1|0.6|hare k=a87 u=fff h=a87 a=ba9|Zigzags at 18 miles an hour. Then stops, in plain view.
Snowshoe hare|w|W|5|0.72|hare k=fff u=fff h=fff a=fff l=fff|Changes color twice a year whether or not it snows.
Virginia opossum|wr|*n|2|0.72|coon k=aaa u=ccc h=fff a=223 b=e79 l=445 t=eab q=eab|Has fifty teeth, more than any other land mammal here, and faints.
Raccoon|wrs|*n|1|0.78|coon k=887 u=aaa h=ccc m=223 l=445 t=998 q=334|Washes its food to feel it better. Sixth sense, in the hands.
Striped skunk|lw|*n|2|0.64|skunk k=223 u=223 s=fff c=fff t=223 q=fff l=112|Stamps its feet first. That was the warning.
Red fox|lwr|*|2|0.76|fox k=d63 u=fff l=112 q=fff i=fff a=112|A family raised kits right on the UW campus, and the whole campus watched.
Gray fox|wt|*n|4|0.74|fox k=99a u=d95 h=99a y=fff l=c74 t=99a q=112 i=fff|The one that climbs trees.
Coyote|lw|*n|3|0.84|wolf k=a97 u=edc l=c96 q=223 i=fff a=c85 h=ba8|Lives in the city, crosses at the light.
Gray wolf|w|*n|5|1.1|wolf k=99a u=ddd l=ccb q=334 i=fff a=776 h=aaa|Back in Wisconsin since the 1970s, on its own four feet.
Bobcat|w|*n|5|0.9|cat k=b86 u=fed o=543 l=ca8 q=223 y=fed i=fff|Its tail is black on top and white underneath.
Black bear|w|SUF|5|1.2|bear k=223 u=334 h=223 i=a75 l=112|Mostly up north. Now and then one walks south and makes the news.
River otter|so|*|4|0.84|otter k=543 u=a87 h=654 i=ba8 l=432|Slides down snowbanks when walking would do.
American mink|s|*|3|0.6|weasel k=432 u=432 h=432 i=fff q=223|Lives along the lakeshore and is always late for something.
Long-tailed weasel|lw|SUF|4|0.54|weasel k=a64 u=fe9 h=a64 i=fe9 q=112|Does a small mad dance that hypnotizes rabbits.
Ermine|lw|W|5|0.46|weasel k=fff u=fff h=fff i=fff q=112 l=fff|The same weasel in its winter coat. Kings wore about fifty at a time.
American badger|l|*n|4|0.92|badger k=998 u=dcb h=445 c=fff y=fff l=223 a=223|The state’s nickname is really about miners who dug homes in the hills.
Fisher|w|*|5|0.76|otter k=432 u=432 h=654 l=223|Doesn’t fish. Eats porcupines, face first.
Porcupine|wt|*n|4|0.86|hog k=432 u=543 h=432 x=eda l=223|About 30,000 quills. It cannot throw them.
White-tailed deer|wl|*|2|0.98|deer k=b75 u=fff q=fff i=fff A=dba|Jumps eight feet from standing.
White-tailed fawn|wl|SU|3|0.62|deer k=c75 u=fff o=fff q=fff i=fff|Has almost no smell, and lies very still.
Elk|w|F|5|1.24|deer k=a86 u=cb9 h=643 l=432 q=ed9 A=ca7 H=643|Gone by 1886, brought back in 1995 with 25 of them.
Moose|sw|F|5|1.24|moose k=432 u=543 h=543 l=998 A=ba7 H=432|One or two wander in from Michigan and make the news.
Big brown bat|a|SUFn|1|0.6|bat k=432 u=754 r=543|Eats beetles by the thousand and lives in your attic.
Little brown bat|as|SUFn|3|0.48|bat k=432 u=865 r=543|Can live past thirty. It weighs as much as two pennies.
Eastern red bat|aw|SUFn|3|0.54|bat k=643 u=d64 r=a53|Hangs in a tree looking exactly like a dead leaf.
Hoary bat|a|SFn|4|0.68|bat k=432 u=ccb r=ca8|The biggest one here. Wears frost all year.
Silver-haired bat|aw|SFn|4|0.52|bat k=223 u=445 r=334|Flies so slowly you could nearly keep up.
`
export const cold = `
Painted turtle|so|SUF|1|0.6|turtle k=354 r=c43 h=354 s=fd4 u=fc5|Can go months without breathing, under the ice.
Snapping turtle|so|SUF|2|1.05|turtle k=543 r=432 h=665 s=776 x=432 T u=ca8|Older than you think. Some of them passed a hundred.
Spiny softshell|so|SUF|3|0.84|turtle k=a97 r=ca8 h=997 s=dc9 F o=543 u=fff|Flat as a pancake, with a snorkel.
Common map turtle|so|SUF|2|0.66|turtle k=564 r=665 h=465 s=dd6 o=8a5 u=fea|The lines on its shell look like a road map. All of them are wrong.
Blanding’s turtle|sl|SUF|4|0.7|turtle k=334 r=223 h=445 o=fd6 i=fd3 s=fd3 u=fd6|Always looks as if it just heard good news.
Wood turtle|sw|SUF|5|0.66|turtle k=864 r=643 h=543 s=e73 x=753 i=e73 u=fc5|Stamps its feet to make worms think it’s raining.
Ornate box turtle|l|SU|5|0.5|turtle k=432 r=432 h=765 s=fd4 o=fd4 u=432|Can shut the door behind itself, completely.
Eastern musk turtle|so|SUF|4|0.42|turtle k=443 r=332 h=443 s=dc8 u=ba6|Its other name is stinkpot. It’s earned.
Common garter snake|lgw|SUF|1|0.72|snake k=342 s=fd4 h=342 u=ed8|Harmless, and more scared than you are.
Eastern milk snake|lw|SUF|3|0.8|snake k=ca8 r=a43 h=a43 u=fff|People thought it milked cows. Think about that for a minute.
Eastern fox snake|ls|SUF|3|0.92|snake k=ca7 o=643 h=b64 u=fea|Shakes its tail in dry leaves and does a rattlesnake.
DeKay’s brownsnake|lgr|SUF|2|0.44|snake k=976 s=ca8 h=865 u=eca|Lives under your porch and eats only slugs and worms.
Red-bellied snake|w|SUF|3|0.42|snake k=765 s=a98 h=654 u=e53 n=e95|About as long as a pencil.
Eastern hognose|l|SU|5|0.72|snake k=a86 o=543 h=975 u=dcb|Plays dead. Turn it over and it flips back, to prove how dead it is.
Bullsnake|l|SU|5|1.05|snake k=da7 o=643 h=ca7 u=fea|Six feet of hissing. That’s the whole defense.
Northern water snake|s|SUF|2|0.88|snake k=765 r=643 h=654 u=dcb|Basks on lakeside rocks. Not a cottonmouth, whatever anybody says.
Smooth green snake|lg|SU|4|0.52|snake k=6b4 h=6b4 u=fea|Eats caterpillars and looks like a blade of grass.
Ring-necked snake|w|SUF|4|0.4|snake k=445 h=334 n=fb4 u=fb4|Wears a collar to go under rocks.
Timber rattlesnake|w|SU|5|0.98|snake k=ca7 r=432 h=ba7 q=ed9 u=eda|Lives on the river bluffs. Wave from a distance.
Six-lined racerunner|l|SU|5|0.5|newt k=564 s=fe6 h=475 t=79a u=eee|Eighteen miles an hour, for a lizard.
Common five-lined skink|wl|SU|4|0.44|newt k=223 s=fd6 h=a64 t=38d u=ccb|Leaves the blue tail behind and goes on without it.
American toad|lgw|SUFn|1|0.56|frog k=865 u=ed9 x=643 o=543 e=fd4 i=ca8|Doesn’t give you warts. Drinks through its seat.
Spring peeper|ws|Sn|2|0.32|frog k=b86 u=fed X=754 e=fd6 i=eda|The size of a quarter, and louder than traffic.
Gray treefrog|wtn|SUn|2|0.4|frog k=998 u=fff o=665 l=998 f=fc4 e=fd6|Turns green or gray in half an hour, depending.
Green frog|s|SUF|1|0.52|frog k=5a4 u=fe9 h=6b4 s=8a5 e=fd4|Sounds exactly like a loose banjo string.
American bullfrog|s|SU|3|0.8|frog k=684 u=ed8 o=463 l=573 e=fd4 i=fd6|Eats anything that fits, and is optimistic about what fits.
Northern leopard frog|sl|SUF|2|0.52|frog k=6a4 u=fff o=342 s=dc7 e=fd4|Has been to space.
Pickerel frog|s|SUF|4|0.5|frog k=b96 u=fe8 o=543 s=dc8 e=fd4|Its spots are square. That’s how you tell.
Wood frog|w|SU|3|0.44|frog k=b75 u=fed m=321 s=da8 e=fd4|Freezes solid all winter, then starts its heart again.
Boreal chorus frog|sl|S|2|0.32|frog k=876 u=fed s=543 m=432 e=fd4|A thumbnail run down a plastic comb.
Eastern tiger salamander|sw|SFn|3|0.62|newt k=334 o=dc4 h=334 u=776|Crosses roads on the first warm wet night of the year.
Spotted salamander|w|Sn|4|0.52|newt k=334 o=fd3 u=778|Can live thirty years and be seen about twice.
Blue-spotted salamander|w|SF|3|0.42|newt k=334 o=6ad u=445|Looks like old enamel cookware.
Eastern red-backed salamander|w|SF|3|0.38|newt k=334 r=c53 u=998|Has no lungs. Breathes through its skin.
Central newt|so|SUF|4|0.4|newt k=875 o=d43 u=fc5 t=986|Lives in water, then on land, then thinks better of it.
Mudpuppy|s|*n|4|0.66|newt k=865 o=432 g=d34 u=ba8|Keeps its gills for life. People said it barked.
`
export const flyers_ = `
Monarch|gl|SUF|1|0.6|leaf k=f83 r=112 s=112 o=fff u=112|The one in September flies to Mexico. It has never been there before.
Viceroy|sg|SUF|3|0.54|leaf k=e73 r=112 s=112 R=112 o=fff u=112|Dresses as a monarch. Look for the extra line across the back wing.
Eastern tiger swallowtail|gw|SU|2|0.72|leaf k=fd4 r=112 s=112 t=fd4 q=112 o=fe8 u=432|Its caterpillar has fake eyes and a fake tongue.
Black swallowtail|gl|SU|2|0.64|leaf k=223 r=112 n=fd5 t=223 q=112 o=fd5 e=e63 e1 u=112|Lays its eggs on your dill.
Giant swallowtail|gw|UF|5|0.82|leaf k=432 r=321 n=fd4 t=432 q=fd4 o=fd4 u=dc8|The largest butterfly in North America. Its young look like bird droppings.
Red admiral|wgr|SUF|1|0.5|leaf k=334 r=112 n=f64 R=f64 o=fff u=334|Will land on you if you stand still. Likes salt.
Painted lady|gl|SUF|1|0.5|leaf k=f95 r=223 o=fff e=36a e1 E=432 s=432 u=754|Found on every continent but one, and it’s not for lack of trying.
Mourning cloak|w|SF|2|0.6|leaf k=524 r=fe9 R=fe9 o=58c u=223|Sleeps through winter under bark. The first butterfly of the year.
Question mark|w|SUF|2|0.52|leaf k=e84 r=a53 w=543 o=432 t=543 q=99c u=754|Has a tiny silver question mark under its wing. The answer’s on the next one.
Eastern comma|w|SUF|2|0.48|leaf k=e84 r=754 s=432 w=a53 o=fff u=754|Same family, simpler punctuation.
Common buckeye|gl|UF|3|0.48|leaf k=a75 r=865 e=48c E=432 n=fea o=f95 u=754|Six eyes, none of which work.
Great spangled fritillary|gl|U|2|0.6|leaf k=e84 r=a53 w=d73 s=543 o=fed u=a64|Spends its first winter as a caterpillar the size of a comma.
Regal fritillary|l|U|5|0.66|leaf k=e63 r=112 w=334 o=fff s=432 u=432|Needs real prairie, and there’s hardly any left.
Meadow fritillary|l|SUF|3|0.4|leaf k=e84 r=b64 s=432 o=432 u=865|Flies low, in straight lines, on business.
Karner blue|l|SU|5|0.34|leaf k=67c r=334 R=f83 o=fff u=99c|Endangered, and Wisconsin has more of them than anywhere.
Spring azure|wg|S|2|0.32|leaf k=9ae r=bcf u=bce|Named by looking up.
Eastern tailed-blue|lg|SUF|2|0.28|leaf k=78c r=445 R=f94 t=78c q=112 u=99c|The tails look like feelers, so birds bite the wrong end.
American copper|l|SUF|3|0.3|leaf k=f73 r=443 w=543 R=f73 o=112 u=765|Defends one flower against all comers.
Bronze copper|s|SUF|4|0.36|leaf k=e84 r=445 w=ccc R=f73 o=112 u=998|Lives in wet meadows, near nobody.
Coral hairstreak|lg|U|4|0.32|leaf k=a75 r=865 R=f64 o=f64 u=754|Goes wild for butterfly weed.
Banded hairstreak|w|U|3|0.32|leaf k=654 r=543 n=ccb t=654 q=f73 u=543|Two of them spiraling up through a sunbeam are having an argument.
Clouded sulphur|lg|SUF|1|0.42|leaf k=fe5 r=334 o=fa4 u=dd8|Drinks from puddles in a crowd. It’s called a puddle club.
Orange sulphur|l|SUF|1|0.44|leaf k=fb3 r=334 o=f73 u=dc6|Followed the alfalfa here.
Cabbage white|lgr|SUF|1|0.4|leaf k=fff r=ddd o=334 u=665|Arrived in Quebec in 1860 and never looked back.
Little wood-satyr|w|SU|2|0.38|leaf k=a86 r=976 e=334 E=fd6 u=865|Bounces instead of flying.
Common wood-nymph|lw|U|2|0.5|leaf k=754 r=643 n=fd6 e=334 E=fd6 e1 u=643|Runs on sap and sunlight.
Northern pearly-eye|w|U|3|0.46|leaf k=a87 r=876 e=334 E=dc9 u=876|Out at dusk when other butterflies have gone in.
Hackberry emperor|wr|U|3|0.44|leaf k=a86 r=432 o=fff e=334 E=c84 e1 u=876|Lands on people. Prefers sweaty ones.
Tawny emperor|w|U|4|0.46|leaf k=c84 r=754 s=754 e=334 E=c84 e1 u=975|Lays up to 500 eggs in one very organized pile.
Silver-spotted skipper|gw|SU|2|0.42|leaf k=643 r=432 n=fc5 w=754 q=fff u=543|Its caterpillar fires its droppings five feet.
Peck’s skipper|lg|SUF|2|0.28|leaf k=c84 r=543 w=fc5 u=975|The one that lands like a tiny jet fighter.
Fiery skipper|lgr|UF|3|0.28|leaf k=fa3 r=a53 s=a53 w=fb4 u=c84|A Southerner, up for the lawns.
Pearl crescent|lgr|SUF|1|0.32|leaf k=f94 r=432 s=543 R=432 u=754|Chases anything orange, including leaves.
Baltimore checkerspot|s|U|4|0.46|leaf k=223 r=e63 R=e63 o=fff s=fed u=112|Tastes terrible, and dresses accordingly.
Red-spotted purple|wr|SU|2|0.58|leaf k=346 r=112 w=47b o=e64 u=112|Pretends to be poisonous. Isn’t.
White admiral|w|SU|3|0.58|leaf k=223 r=112 n=fff w=346 o=e64 u=112|The same species as the red-spotted purple, wearing a sash.
Variegated fritillary|gl|UF|3|0.52|leaf k=d85 r=a53 s=643 n=eb7 o=432 u=976|Its chrysalis looks like jewelry.
Milbert’s tortoiseshell|sw|SUF|4|0.46|leaf k=543 r=432 n=f94 R=fc4 o=58c u=432|Has a band like a sunset seen through nettles.
Luna moth|wn|SUn|4|0.78|moth k=ae9 r=a46 w=ae9 t=ae9 q=ae9 e=fd6 E=a46 u=fff|Has no mouth. Lives a week, and doesn’t spend it eating.
Cecropia moth|wn|SUn|4|0.94|moth k=865 r=ca8 n=e65 w=865 e=fed E=c43 u=d53 B=fff|The biggest moth on the continent: seven inches across.
Polyphemus moth|wn|SUn|3|0.86|moth k=ca7 r=a75 e=69c E=334 n=e9a u=ca8|Named for a cyclops, in spite of having four eyes.
Promethea moth|wn|SUn|5|0.7|moth k=432 r=ca8 w=643 e=79a E=332 u=432|The males fly in the afternoon, following their noses for miles.
Io moth|wn|SUn|3|0.6|moth k=fd5 r=ca6 w=e97 e=36a E=112 e1 u=fc6|Lifts its front wings to show you the eyes underneath.
Hummingbird clearwing|g|SUd|3|0.48|moth k=eef r=843 w=dbb u=8a4 b=843 B=112|You’ll think it was a hummingbird. Everybody does.
White-lined sphinx|gn|SUF|3|0.58|moth k=764 r=ca9 n=fed s=fed w=e78 u=876 B=fff|Drinks like a helicopter refueling.
Rosy maple moth|wn|SUn|3|0.44|moth k=f8a r=e69 n=fe8 w=fe9 u=fe6|Looks like sherbet. Eats maples.
Isabella tiger moth|n|SUn|2|0.42|moth k=fc6 r=da5 o=543 w=fda u=f93 B=432|What a woolly bear grows up to be.
Ilia underwing|wtn|UFn|3|0.56|moth k=665 r=554 w=f53 R=112 s=443 u=665|Plain as bark, until it opens its coat.
Virginia ctenucha|gl|SUd|3|0.46|moth k=445 r=334 w=334 u=36c h=f83|A moth that never got the message about nighttime.
Imperial moth|wn|Un|5|0.88|moth k=fd4 r=a56 o=a56 n=a56 w=fd4 e=a56 E=865 u=a65|Looks like a fallen leaf the size of your hand.
Common green darner|gsa|SUF|1|0.62|dart k=48c h=5b4 t=48c e=654|Some of them migrate to Texas. Their grandchildren come back.
Twelve-spotted skimmer|s|SU|2|0.54|dart k=9ac h=865 p=432 o=432 q=432|Count them.
Widow skimmer|sl|U|2|0.52|dart k=9ac h=543 p=432 o=fff|In mourning, but dressed for a party.
Common whitetail|sr|SU|1|0.5|dart k=dee h=543 o=432|Moons its rivals. That’s really how it works.
Eastern pondhawk|sl|SU|2|0.48|dart k=6ac h=6c5 y=6c5 e=5a5|Eats other dragonflies.
Blue dasher|sg|SU|1|0.44|dart k=7ad h=564 s=dd8 y=fff e=4a9 t=112|Points its tail at the sun to stay cool.
Halloween pennant|ls|U|3|0.46|dart k=c64 h=864 w=fb5 o=643 q=643 p=643|Orange, brown, and early.
Calico pennant|ls|U|3|0.4|dart k=c23 h=632 p=a43 q=432 r=112|Sits on the very tip of things and waves.
Black saddlebags|sa|U|2|0.54|dart k=223 h=223 p=112 r=dd6|Always looks as if it’s about to go on a trip.
Ruby meadowhawk|ls|UF|2|0.36|dart k=d32 h=a42 y=ca8 e=832|Out until the first hard frost.
Eastern amberwing|s|U|3|0.3|dart k=c74 h=865 w=fa3 e=632|Under an inch long, and does an impression of a wasp.
Hine’s emerald|s|U|5|0.6|dart k=354 h=253 s=fd6 e=3d8|Endangered. Its young share burrows with crayfish that eat them.
Ebony jewelwing|sw|SU|2|0.52|dart F k=296 h=2a7 w=223 e=253|Flutters like a butterfly that owns a tuxedo.
American rubyspot|s|UF|4|0.48|dart F k=754 h=a42 p=d23 e=632|Only lives where the water moves.
Familiar bluet|s|SUF|1|0.42|dart F k=5ae h=5ae r=112 e=48c|A blue thread that decided to fly.
Violet dancer|s|U|3|0.4|dart F k=a5d h=a5d t=5ae r=112 e=649|Yes, it’s really that purple.
Eastern forktail|s|SUF|1|0.36|dart F k=223 h=7c5 t=4ae s=7c5 e=6b5|The most common damselfly there is, and nobody knows its name.
Dot-tailed whiteface|s|SU|3|0.38|dart k=223 h=332 y=fff t=fd4 e=643|White face, one yellow dot. Filed correctly.
`
export const bugs = `
Big dipper firefly|lg|Un|1|0.36|beetle k=432 h=f95 r1 g=ef6 l=432|Writes a glowing J in the air. Each kind has its own handwriting.
Multicolored Asian lady beetle|grw|SUF|1|0.34|beetle k=e63 h=fff y=112 o=112 O=11|The one in your window in October. It bites.
Convergent lady beetle|gl|SUF|3|0.32|beetle k=d43 h=112 p=fff o=112 O=8|A native one. Eats 5,000 aphids in its life.
Twenty-spotted lady beetle|g|SU|4|0.26|beetle k=fed h=fed o=112 O=13|Skips the aphids and eats mildew.
Common eastern bumble bee|gl|SUF|1|0.42|bee k=112 h=fd4 q=112 r=112 y=112|Only the first stripe is yellow. Buzzes a flower at exactly the right note.
Rusty patched bumble bee|gl|SUF|5|0.42|bee k=fd4 h=fd4 p=b53 r=112 y=112|The first endangered bee in the lower 48. It lives in Madison, on purpose.
Tricolored bumble bee|gl|SUF|2|0.42|bee k=fd4 h=fd4 p=e63 r=112 y=fd4|Orange belt.
Western honey bee|gr|SUF|1|0.34|bee k=e95 h=b86 r=543 y=432|Wisconsin’s state insect. Not from here either.
Bicolored sweat bee|gl|SUF|2|0.32|bee k=fd4 h=3b6 r=223 y=3b6|Bright green in front, wasp behind. Wants your salt.
Leafcutter bee|g|SU|3|0.32|bee k=445 h=887 r=dcb y=334|Those neat round holes in the rosebush.
Eastern carpenter bee|rg|S|3|0.48|bee k=223 h=fd5 r=112 q=223 y=fff|The one hovering in your face can’t sting. It’s all he’s got.
Bald-faced hornet|wr|UF|3|0.44|bee F k=112 h=112 q=fff r=112 y=fff|Builds a paper football and lives in it.
Eastern yellowjacket|rl|UF|1|0.36|bee F k=fd3 h=223 r=112 y=fd3|Came for the brat. Stayed for the soda.
Northern paper wasp|rg|SUF|2|0.42|bee F k=b53 h=432 r=332 q=332 y=b53|Can recognize faces.
Great golden digger wasp|gl|U|3|0.52|bee F k=e73 h=332 r=112 O y=332 l=e73|Digs a hole for every egg and stocks it with crickets.
Eastern cicada killer|lr|U|4|0.62|bee F k=fd4 h=643 r=112 y=a53|Two inches long and completely uninterested in you.
Giant ichneumon wasp|t|U|4|0.52|bee F k=fd4 h=b64 r=643 T y=fd4|That’s not a stinger. It’s a drill, for solid wood.
Common true katydid|wt|UFn|2|0.46|hopper k=5a4 w=6b5 A e=fea|Katy did. Katy didn’t. All night.
Fall field cricket|lgr|UFn|1|0.42|hopper k=223 w=332 T=0.8 A l=223 f=332|Count the chirps in 14 seconds, add 40, and there’s your temperature.
Snowy tree cricket|wg|UFn|3|0.36|hopper k=dfc w=efd A T=0.9 l=cea f=cea|The most accurate thermometer on the block.
Carolina grasshopper|lr|UF|1|0.48|hopper k=a87 w=865 l=a87 f=ca8|Looks like dirt, flies like a mourning cloak.
Differential grasshopper|lg|UF|2|0.48|hopper k=ba4 w=875 l=dc5 r=223 f=d63|Herringbone tights.
Chinese mantis|g|UF|3|0.62|mantis k=7a4 w=a75|Turns its head to watch you leave.
Northern walkingstick|wt|UF|3|0.66|stick k=865|Has been a stick for longer than there have been sticks to be.
Dog-day cicada|wt|U|1|0.5|fly U k=354 h=253 r=223 w=dfe e=432 y=5a4|The sound of August.
Seventeen-year cicada|wt|SU|5|0.5|fly U k=223 h=112 r=a53 w=fb6 e=e22 y=223|Brood XIII came up in Wisconsin in 2024. See you in 2041.
Boxelder bug|r|SFU|1|0.36|bug k=334 h=112 x=d43 r=d43 q=223|Sits on the sunny side of the house and does nothing at all.
Large milkweed bug|g|UF|2|0.36|bug k=f63 h=112 x=112 q=112|Orange because it tastes like it.
Wheel bug|gw|UF|4|0.48|bug k=776 h=665 x=554 c=998 l=754|Has half a gear on its back. Don’t pick it up.
Milkweed beetle|g|U|2|0.38|beetle k=d43 h=d43 o=112 O=6 y=d43|Has four eyes. Its feelers grow through the middle of them.
Dogbane beetle|g|U|3|0.32|beetle k=2a8 h=36b y=b53 l=346|Every color, depending on where you stand.
Japanese beetle|g|U|1|0.32|beetle k=b63 h=2a5 y=2a5 l=253|Beautiful. Please don’t tell the roses.
June bug|n|SUn|1|0.38|beetle k=843 h=632 y=632 l=632|Terrible at flying and won’t hear otherwise.
Reddish-brown stag beetle|wn|Un|3|0.52|beetle k=742 h=531 y=531 j=531 l=531|The jaws are for wrestling. Nobody gets hurt.
Six-spotted tiger beetle|w|SU|2|0.38|beetle k=2c6 h=2c6 y=2c6 o=fff O=6 l=2a6|Runs so fast it goes blind and has to stop to look.
Caterpillar hunter|w|SU|4|0.48|beetle k=2a5 h=224 y=224 r1 l=224|Climbs trees to do its job.
Whirligig beetle|o|SUF|2|0.28|beetle k=223 h=223 y=223 l=443|Has one pair of eyes for above the water and one for below.
Eyed click beetle|w|SU|4|0.52|beetle k=334 h=445 p=112 y=334 l=223|Falls over, snaps, and it’s six inches in the air.
American carrion beetle|w|SU|3|0.4|beetle k=332 h=fd6 y=112 o=112 O=1|Tidies up.
Goldsmith beetle|n|Un|4|0.4|beetle k=fc4 h=fd5 y=eb4 l=b64|A gold beetle that comes to the porch light. No catch.
Common water strider|o|SUF|1|0.4|bug k=443 h=443 x=443 q=443 L l=332|Walks on the lake. Feels a ripple from across the bay.
Giant water bug|on|SUFn|4|0.62|bug k=865 h=754 x=754 q=643 j=865 l=754|Known in some places as the toe-biter. For a reason.
Water scorpion|s|SUF|4|0.52|bug k=754 h=643 x=654 q=643 j=754 T l=643|Not a scorpion. The tail’s a snorkel.
Green lacewing|gn|SUFn|2|0.36|fly k=8d6 h=8d6 w=dfd e=fc3 y=9d6 U|Lays each egg on top of its own little hair.
Antlion|ln|U|4|0.42|fly k=998 h=887 w=eee e=334 U T|The young dig a cone in the sand and wait at the bottom.
Giant mayfly|nso|SU|2|0.44|fly k=dc6 h=ba5 w=eed e=754 U T|Comes off the lake in clouds that show up on weather radar.
Caddisfly|sn|SU|2|0.3|fly k=a86 h=865 w=ca8 e=334 U|Its young build themselves sleeping bags out of gravel.
Giant crane fly|lnr|SUF|1|0.5|fly k=a87 h=998 w=eee L|Not a huge mosquito. Can’t bite. Can’t do much.
Common hover fly|g|SUF|1|0.28|fly k=fc3 r=112 h=465 w=eef e=832|A fly in a bee costume, holding perfectly still in midair.
Robber fly|lg|U|3|0.42|fly k=887 r=332 h=876 w=ddc e=354|Catches bees in flight. Has a mustache.
Floodwater mosquito|sw|SUn|2|0.32|fly k=765 r=eee h=654 w=eee L e=334|Unofficial state bird.
Black carpenter ant|wt|SUF|1|0.36|ant k=223|Doesn’t eat the wood. Just redecorates.
Red wood ant|w|SU|2|0.32|ant k=223 h=c53 t=223|Builds mounds knee high, with the sunny side longer.
Candy-striped leafhopper|g|UF|3|0.26|bug k=28b h=fd4 x=e33 q=e33 r=e33 l=fd4|A quarter of an inch long and dressed for the circus.
Buffalo treehopper|gt|UF|4|0.32|beetle k=6b4 h=5a4 y=5a4 x=6b4 l=5a4|A thorn with opinions.
Meadow spittlebug|gl|S|2|0.28|bug k=ba7 h=976 x=754 q=754|Lives in a home made of spit. Jumps 100 times its height.
European earwig|rgw|SUFn|1|0.32|worm F k=754 h=632 A=632 l=ca8 T=9|Has never gone in anybody’s ear.
`
export const crawlers = `
Yellow garden spider|gl|UF|2|0.6|spider k=223 r=fd4 h=ccc L=1.2 l=112 f=b63|Signs its web with a zigzag every morning.
Banded garden spider|lg|UF|3|0.52|spider k=ddb r=332 h=ccc L=1.2 l=ca8 f=432|Eats the whole web at night and makes another.
Goldenrod crab spider|g|SUF|3|0.34|spider k=fe6 o=d56 h=fe9 l=fe8|Turns yellow or white to match its flower. Takes a week.
Bold jumping spider|rgt|SUF|1|0.4|spider k=223 o=fff h=223 j=3d9 e=fff l=334|Watches you back. Likes laser pointers.
Zebra jumping spider|r|SUF|2|0.3|spider k=223 r=fff h=223 o=fff l=776|Sticks a safety line before every leap.
Carolina wolf spider|lw|SUFn|2|0.56|spider k=876 o=432 h=865 e=8fc L=0.9 l=876|Shine a light at the lawn. Every green spark is one of these.
Dark fishing spider|st|SUn|4|0.68|spider k=765 r=432 h=865 L=1.3 l=876 f=432|Runs across water and catches minnows.
Marbled orbweaver|w|F|3|0.5|spider k=f93 o=632 h=ca8 l=e73 f=fff|Halloween colors, right on time.
Cross orbweaver|rn|UF|1|0.48|spider k=b64 o=fff h=a86 l=ca8 f=754|Lives under porch lights, because it isn’t stupid.
Long-jawed orbweaver|s|SU|3|0.38|spider k=ca6 h=ba5 L=1.7 j=643 l=ba6|Stretches out along a stem and disappears.
Cellar spider|r|*|1|0.36|spider k=ca9 h=ca8 L=1.9 l=ba9|Vibrates when bothered until it’s a blur.
Eastern daddy longlegs|wtr|SUF|1|0.42|spider k=865 h=754 L=2 l=332|Not a spider, and not venomous, whatever your cousin said.
Book scorpion|r|*|5|0.24|spider k=a65 h=b75 j=b75 L=0.6 l=ca8|Harmless, tiny, and lives in old libraries eating dust mites.
Grove snail|gw|SUF|2|0.42|snail k=fd5 r=643 h=a97|Comes in yellow, pink or brown, striped or not.
Whitelip snail|w|SUF|1|0.44|snail k=ba7 r=a86 h=876|Has thousands of teeth, all on its tongue.
Leopard slug|gr|SUFn|2|0.52|snail F h=a98 o=432|Dangles from a rope of slime on a date.
American giant millipede|w|SUF|3|0.52|worm F k=543 r=c43 h=432 l=d53 T=15 A=c43|Has a lot of legs. Not a thousand. Nobody’s perfect.
House centipede|r|*n|2|0.46|worm F L k=ca8 r=754 h=a86 l=ca7 T=9 A=ca8|Terrifying. On your side.
Stone centipede|w|SUF|2|0.4|worm F k=b63 h=a43 l=c84 T=10 A=b63|Outruns nearly anything its own size.
Pill bug|rwg|SUF|1|0.32|beetle k=778 h=667 y=667 r=889 l=556|Not an insect. It’s a crustacean that moved inland.
Nightcrawler|lgr|SUFn|1|0.5|worm F k=c76 r=b65 h=a54 T=11|Every one in Wisconsin came over in somebody’s potted plant.
Woolly bear|lr|F|1|0.46|worm k=112 r=c63 O x=332 h=112|A wide brown band means a mild winter. It’s right about half the time.
Monarch caterpillar|g|SUF|2|0.44|worm k=fff r=fd4 s=112 h=112 A=112|Eats one plant, and eats all of it.
Black swallowtail caterpillar|g|SU|2|0.44|worm k=6c5 s=112 h=6c5 A=f93|Has pop-out orange horns that smell awful.
Cecropia caterpillar|w|U|4|0.62|worm k=6c8 x=f93 h=6c8 l=58c|Green, blue, yellow and red, and as fat as your thumb.
Eastern tent caterpillar|w|S|1|0.36|worm k=334 s=58c x=b75 h=112|Pitches a tent in the cherry tree with all its brothers and sisters.
Hickory tussock caterpillar|w|UF|3|0.42|worm k=fff s=112 x=fff h=112|Fluffy. Don’t.
Prairie crayfish|ls|SU|4|0.54|spider k=954 h=a64 j=b65 l=854 L=0.7|Digs a chimney in the lawn and lives at the bottom of it.
`
// The ones people swear by. The first two dozen come from loggers, miners and
// students; the last few are only visiting from a very long time ago.
export const legends = `
Hodag|w|*n|5|1|hodag|Rhinelander, 1893. A man named Shepard caught one, charged a dime, and it was made of wood.
Jackalope|l|*|5|0.74|hare k=b97 u=fff A=dba|Sings back to cowboys, in tenor.
Hidebehind|w|*n|5|1.2|hidebehind|Always directly behind you. Loggers blamed it for a lot.
Squonk|w|Fn|5|0.8|hog k=a98 u=ba9 x1 h=a98 b=c76 e=6cf|So sad about its skin that it dissolves into tears if you catch it.
Splintercat|t|*n|5|0.92|cat k=b75 u=dba o=432 i=fff q=112|Flies headfirst through trees. That’s why some have no tops.
Sidehill gouger|l|*|5|0.94|gouger|Its left legs are shorter, so it can only go round the hill one way.
Axehandle hound|w|*n|5|0.8|axehound|Shaped like an axe, eats only the handles.
Hugag|w|*|5|1.1|moose k=876 u=987 h=654 l=765 q=765|Can’t lie down, so it leans on trees to sleep. Look for the tilted ones.
Gumberoo|w|*n|5|1.04|bear k=332 u=332 h=332 i=443 b=112|Bounces everything back, bullets included. Only fears fire.
Agropelter|tw|*n|5|0.8|coon k=332 u=443 h=443 y=ca8 q=112 t=332|Throws branches at loggers, and rarely misses.
Wampus cat|w|*n|5|0.98|cat k=335 u=446 h=335 e=fd3 q=112 o=446|Has six legs: four for running, two for fighting.
Teakettler|w|*|5|0.6|fox k=a87 u=cb9 l=876 q=cb9 a=a87 h=ba9 b=fff|Walks backward, steam coming out of its mouth, whistling.
Hoop snake|l|U|5|0.9|hoop|Takes its tail in its mouth and rolls after you.
Snow snake|l|W|5|0.8|snake k=fff h=fff e=f69 u=eef|All white, with pink eyes. You only find it by tripping.
Goofus bird|a|*|5|0.6|crow k=e84 u=fc5 h=3a7 w=48c t=c33 T=1.4 b=fd4|Flies backward. Doesn’t care where it’s going, only where it’s been.
Gillygaloo|l|SU|5|0.62|fowl k=fff u=fff h=d33 w=ddc V=fff b=fd4 l=fd4|Lays square eggs, so they don’t roll down the hill. Boiled, they’re dice.
Lake Monona serpent|o|Un|5|1|serpent|In 1897 the papers said twenty feet long, with a head like a boat.
Beast of Bray Road|r|Fn|5|1.24|wolf k=543 u=654 l=432 q=332 h=543 e=fa3 a=432|Elkhorn, 1991. Several people, one road, no explanation.
Ridgeway Phantom|r|*n|5|1|phantom|West of town, since the 1840s: a dog, a pig, a ball of fire, a headless man.
Escaped flamingo|lso|*|5|0.92|heron k=f7a u=f8b h=f7a N=f7a w=e69 b=fed Q=112 l=e69|Madison’s official bird, since 2009. Officially plastic.
Albino badger|l|*n|5|0.92|badger k=fff u=fff h=fff c=fff y=fff l=edc a=edc b=f9a|Luck, if it looks at you first.
Terrace chair crab|s|SU|5|0.6|chaircrab|Nobody’s ever seen one walk. The chairs do move, though.
Golden gopher, lost|l|F|5|0.6|chip k=fc3 u=fe8 s=a53 C=a53 t=da3 q=a53|A long way from Minneapolis. Doesn’t want to talk about the axe.
Moonlight elk|w|Wn|5|1.24|deer k=8cf u=cef h=9df l=7be q=fff A=fff H=8cf i=cef g1|Leaves no prints. Look for the place there should be some.
Passenger pigeon|aw|S|5|0.56|dove k=69b u=d86 h=69b N=b76 w=79a T=1.7 b=223 l=d54|In 1871 a hundred and thirty-six million nested in Wisconsin. The last wild one here was 1899.
Carolina parakeet|wg|U|5|0.48|thrush k=5b4 u=7c5 h=fd3 C=f73 w=4a4 T=1.5 b=fed|North America had its own parrot, up to 1918. A few got as far as here.
Giant beaver|so|*n|5|1.5|beaver k=643 u=754 h=754 i=ba8|Eight feet long. Really did live here, ten thousand years ago.
Stag-moose|w|*n|5|1.3|moose k=754 u=865 h=865 l=a98 A=ca8|A deer the size of a moose with a head of antlers nobody would believe.
Mastodon|l|*n|5|1.5|tusk k=754 u=643 h=865 l=643 t=643|The Boaz one was found by four brothers after a flood in 1897. It’s in the Geology Museum.
Woolly mammoth|l|W|5|1.6|tusk k=a64 u=865 h=b75 l=865 t=865 H=b75|Kenosha County, with butcher marks. Somebody had lunch 14,500 years ago.
`
