// Everything a picture might need in it, in one bundle for the page.
import * as figures from "../../components/madison/figures"
import * as models from "../../components/madison/models"
import * as autos from "../../components/madison/autos"
import * as cycles from "../../components/madison/cycles"
import * as flotilla from "../../components/madison/flotilla"
import * as aloft from "../../components/madison/aloft"
import * as hulls from "../../components/madison/hulls"
import * as wardrobe from "../../components/madison/wardrobe"
import * as arms from "../../components/madison/arms"
import * as invaders from "../../components/madison/invaders"
import * as loot from "../../components/madison/loot"
import * as gliders from "../../components/madison/gliders"
import * as gear from "../../components/madison/gear"
import * as rides from "../../components/madison/rides"
import * as suits from "../../components/madison/suits"
import * as loose from "../../components/madison/loose"
import * as controls from "../../components/madison/menu"
import { squad } from "../../components/madison/heist"
import { valuables } from "../../components/madison/valuables"
import { reginald } from "../../components/madison/mascot"
Object.assign(window, {
  kit: {
    figures,
    models,
    autos,
    cycles,
    flotilla,
    aloft,
    hulls,
    wardrobe,
    arms,
    invaders,
    loot,
    loose,
    gliders,
    gear,
    rides,
    suits,
    menu: controls,
    reginald,
    squad,
    valuables,
  },
})
