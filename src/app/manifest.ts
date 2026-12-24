import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest { return { name:"Gagan AI Tutor", short_name:"Gagan", description:"A personal learning companion for NEET aspirants.", start_url:"/", display:"standalone", background_color:"#111119", theme_color:"#111119", icons:[] }; }
