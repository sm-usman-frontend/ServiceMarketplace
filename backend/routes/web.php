<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/sitemap.xml', function () {
    $urls = [
        ['loc'=>config('app.url').'/', 'changefreq'=>'daily', 'priority'=>'1.0'],
        ['loc'=>config('app.url').'/contractor', 'changefreq'=>'weekly', 'priority'=>'0.6'],
        ['loc'=>config('app.url').'/office', 'changefreq'=>'monthly', 'priority'=>'0.5'],
    ];
    foreach (DB::table('provider_profiles')->join('users','users.id','=','provider_profiles.user_id')
        ->where('provider_profiles.application_status','approved')->where('provider_profiles.is_active',true)
        ->select(['provider_profiles.id','provider_profiles.updated_at'])->get() as $provider) {
        $urls[]=['loc'=>config('app.url')."/providers/".$provider->id,'changefreq'=>'weekly','priority'=>'0.8'];
    }
    $xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';
    foreach($urls as $url){
        $xml.='<url><loc>'.htmlspecialchars($url['loc'],ENT_XML1).'</loc>';
        foreach(['en','ur','roman'] as $locale){
            $separator=str_contains($url['loc'],'?')?'&':'?';
            $xml.='<xhtml:link rel="alternate" hreflang="'.$locale.'" href="'.htmlspecialchars($url['loc'].'?locale='.$locale,ENT_XML1).'"/>';
        }
        $xml.='<changefreq>'.$url['changefreq'].'</changefreq><priority>'.$url['priority'].'</priority></url>';
    }
    $xml.='</urlset>';
    return response($xml,200,['Content-Type'=>'application/xml; charset=UTF-8']);
});
