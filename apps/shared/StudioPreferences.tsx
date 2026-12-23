// Resolve the visitor's explicit preference before the first paint, including on static pages.
export function StudioPreferences() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `(function(){try{
    var r=document.documentElement;
    function read(key){
      var m=document.cookie.match(new RegExp("(?:^|; *)mb_"+key+"=([^;]*)"));
      return m?m[1]:localStorage.getItem("mb_"+key);
    }
    if(read("theme")==="day")r.dataset.theme="day";
    if(read("motion")==="off")r.dataset.motion="off";
  }catch(e){}})();`,
      }}
    />
  );
}
