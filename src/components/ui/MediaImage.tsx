interface Props{src?:string|null;alt:string;className?:string;fallback?:string;}
export function MediaImage({src,alt,className='',fallback='/media/kairo-demo-poster.jpg'}:Props){return <img src={src||fallback} alt={alt} loading="lazy" onError={e=>{const img=e.currentTarget;if(img.src!==new URL(fallback,window.location.href).href)img.src=fallback;}} className={className}/>}
