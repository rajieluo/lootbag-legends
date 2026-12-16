/**
 * Daily challenge rewards (Roger, Dec 12; cut Dec 13): Stardust for finishing the day's challenge, paid once per day
 * (key `daily:<day>`), on top of the normal Stardust for the run. Mastery XP needs nothing here: the end
 * screen records every finished run, dailies included, for its champion.
 */
import { addStardust } from './cosmetics';
import { dailyRewardKey, dailyStardust, onDailyFinished } from './dailyStore';

let installed = false;
export function installDailyRewards() {
  if (installed) return;
  installed = true;
  onDailyFinished((r) => { addStardust(dailyStardust(r), `daily #${r.day}`, dailyRewardKey(r.day)); });
}
installDailyRewards();
