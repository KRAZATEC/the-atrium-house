import {plan} from '../world/plan'
document.querySelector('main')!.textContent=plan.levels.map(l=>l.name).join(' · ')
