import {DiscordSDK} from '@discord/embedded-app-sdk';
const q=new URLSearchParams(location.search);
window.DISCORD=q.has('frame_id');
window.boot=(async()=>{
  if(!window.DISCORD)return 'browser-'+(q.get('room')||'test'); // testing outside Discord
  const sdk=new DiscordSDK(location.hostname.split('.')[0]);    // <client id>.discordsays.com
  await sdk.ready();
  return sdk.instanceId; // same for everyone who joins this activity
})();
