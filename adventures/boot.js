/* starts the adventure tools once the page is ready */
/* this page only works inside Safarnama, which holds its data and slides it in and out */
let HOST=null;try{HOST=parent!==window&&parent.ADV&&parent.ADV.HOST}catch(e){}
if(!HOST)location.replace('../');
else HOST.data().then(d=>{Object.assign(window,d);const s=document.createElement('script');s.src='room.js';document.body.append(s)}).catch(()=>{document.querySelector('main').innerHTML='<p class="empty">The adventures did not load. Go back and try again when there is a signal.</p>'});
