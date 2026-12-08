/* Installable app: registers the service worker (offline copy of the app, see sw.js).
   'sw.js' is relative, so it works from a GitHub Pages sub-folder, a custom domain or localhost. */
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost')){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('sw.js',{scope:'./'}).then(reg=>{
      // an installed app can stay open for days: look for a new version whenever it comes back to the screen
      document.addEventListener('visibilitychange',()=>{if(reg&&document.visibilityState==='visible')reg.update().catch(()=>{})});
    }).catch(()=>{});
    /* a new version took over (sw.js activates at once): load it, unless something is playing or a search is running,
       in which case it loads the next time the app is opened */
    const had=!!navigator.serviceWorker.controller;let done=false;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(!had||done)return;done=true;
      const busy=(typeof au!=='undefined'&&au&&!au.paused)||(typeof FINDER!=='undefined'&&FINDER.busy)||(typeof FLOCAL!=='undefined'&&FLOCAL.busy);
      if(!busy)location.reload();
    });
  });
}
