const fs=require('fs'),path=require('path');
const platform=process.argv[2]||'all',root=path.resolve('native-build');
function put(p,data){let f=path.join(root,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,data)}
function asset(p,source){put(p,fs.readFileSync(source))}
const html=fs.readFileSync('index.html','utf8').replace(/<link rel="manifest"[^>]*>/g,'').replace(/<link rel="apple-touch-icon"[^>]*>/g,'');
function web(prefix){put(prefix+'/index.html',html)}
if(platform==='all'||platform==='android'){
 const d='android';
 put(d+'/settings.gradle',`pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS); repositories { google(); mavenCentral() } }
rootProject.name = "Gitphone"
include(":app")
`);
 put(d+'/build.gradle',`plugins { id 'com.android.application' version '8.7.3' apply false }`);
 put(d+'/app/build.gradle',`plugins { id 'com.android.application' }
android {
 namespace 'pl.gitphone.app'
 compileSdk 35
 defaultConfig { applicationId 'pl.gitphone.app'; minSdk 26; targetSdk 35; versionCode 150; versionName '1.5-beta' }
}
`);
 put(d+'/app/src/main/AndroidManifest.xml',`<manifest xmlns:android="http://schemas.android.com/apk/res/android"><uses-permission android:name="android.permission.INTERNET"/><application android:label="Gitphone" android:icon="@drawable/icon" android:theme="@android:style/Theme.Material.NoActionBar" android:usesCleartextTraffic="false"><activity android:name=".MainActivity" android:exported="true" android:configChanges="orientation|screenSize|keyboardHidden"><intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application></manifest>`);
 put(d+'/app/src/main/java/pl/gitphone/app/MainActivity.java',`package pl.gitphone.app;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import android.view.View;
public class MainActivity extends Activity {
 WebView web; ValueCallback<Uri[]> chooser;
 @Override public void onCreate(Bundle b){super.onCreate(b);
  getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  web=new WebView(this);setContentView(web);
  web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setMediaPlaybackRequiresUserGesture(false);
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(chooser!=null)chooser.onReceiveValue(null);chooser=cb;
    try{startActivityForResult(p.createIntent(),12);return true;}catch(Exception e){chooser.onReceiveValue(null);chooser=null;return false;}
   }
  });
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    String u=r.getUrl().toString();if(u.startsWith("file:///android_asset/"))return false;
    if(r.isForMainFrame()){try{startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl()));}catch(Exception ignored){}return true;}return false;
   }
  });
  web.loadUrl("file:///android_asset/index.html");
 }
 @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request==12&&chooser!=null){chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));chooser=null;}}
 @Override public void onBackPressed(){web.evaluateJavascript("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))",null);}
}
`);
 web(d+'/app/src/main/assets');asset(d+'/app/src/main/res/drawable-nodpi/icon.png','icon-192.png');
}
if(platform==='all'||platform==='windows'){
 const d='windows';
 put(d+'/Gitphone.csproj',`<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>WinExe</OutputType><TargetFramework>net8.0-windows</TargetFramework><UseWindowsForms>true</UseWindowsForms><ImplicitUsings>enable</ImplicitUsings><Nullable>enable</Nullable><ApplicationIcon>icon.ico</ApplicationIcon><AssemblyName>Gitphone</AssemblyName><Version>1.5.0</Version></PropertyGroup><ItemGroup><PackageReference Include="Microsoft.Web.WebView2" Version="1.0.2903.40"/><EmbeddedResource Include="index.html" LogicalName="Gitphone.index.html"/></ItemGroup></Project>`);
 put(d+'/Program.cs',`using System.Diagnostics;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
class Program {
 [STAThread] static void Main(){ApplicationConfiguration.Initialize();Application.Run(new PhoneForm());}
}
class PhoneForm : Form {
 readonly WebView2 web=new(){Dock=DockStyle.Fill};
 public PhoneForm(){Text="Gitphone 1.5 beta";Width=900;Height=850;Controls.Add(web);Shown+=async (_,_)=>{
  try{
   string dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Gitphone","1.5");Directory.CreateDirectory(dir);
   string file=Path.Combine(dir,"index.html");
   using(var src=typeof(Program).Assembly.GetManifestResourceStream("Gitphone.index.html")!)using(var dst=File.Create(file))src.CopyTo(dst);
   await web.EnsureCoreWebView2Async();
   web.CoreWebView2.NavigationStarting+=(_,e)=>{if(!e.Uri.StartsWith("file:",StringComparison.OrdinalIgnoreCase)){e.Cancel=true;Open(e.Uri);}};
   web.CoreWebView2.NewWindowRequested+=(_,e)=>{e.Handled=true;Open(e.Uri);};
   web.Source=new Uri(file);
  }catch(Exception e){MessageBox.Show("Zainstaluj Microsoft Edge WebView2 Runtime.\\n"+e.Message,"Gitphone");}
 };}
 static void Open(string uri){try{var u=new Uri(uri);if(u.Scheme=="https"||u.Scheme=="http"||u.Scheme=="roblox")Process.Start(new ProcessStartInfo(uri){UseShellExecute=true});}catch{}}
}
`);
 put(d+'/index.html',html);
 let png=fs.readFileSync('icon-192.png'),header=Buffer.alloc(22);header.writeUInt16LE(1,2);header.writeUInt16LE(1,4);header[6]=192;header[7]=192;header.writeUInt16LE(1,10);header.writeUInt16LE(32,12);header.writeUInt32LE(png.length,14);header.writeUInt32LE(22,18);put(d+'/icon.ico',Buffer.concat([header,png]));
}
if(platform==='all'||platform==='ios'){
 const d='ios',id='A000000000000000000000';
 put(d+'/Gitphone/App.swift',`import UIKit
import WebKit
@main class AppDelegate: UIResponder, UIApplicationDelegate {
 var window: UIWindow?
 func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
  let w=UIWindow(frame:UIScreen.main.bounds);w.rootViewController=PhoneController();w.makeKeyAndVisible();window=w;return true
 }
}
class PhoneController: UIViewController, WKNavigationDelegate, WKUIDelegate {
 var web: WKWebView!
 override var prefersStatusBarHidden: Bool {true}
 override var prefersHomeIndicatorAutoHidden: Bool {true}
 override func viewDidLoad(){super.viewDidLoad();
  let config=WKWebViewConfiguration();config.allowsInlineMediaPlayback=true;config.mediaTypesRequiringUserActionForPlayback=[]
  web=WKWebView(frame:view.bounds,configuration:config);web.autoresizingMask=[.flexibleWidth,.flexibleHeight];web.navigationDelegate=self;web.uiDelegate=self;view.addSubview(web)
  if let file=Bundle.main.url(forResource:"index",withExtension:"html"){web.loadFileURL(file,allowingReadAccessTo:file.deletingLastPathComponent())}
 }
 func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy)->Void) {
  if action.targetFrame?.isMainFrame == true, let url=action.request.url, url.scheme != "file" && url.scheme != "about" && url.scheme != "blob" {
   decisionHandler(.cancel);if UIApplication.shared.canOpenURL(url){UIApplication.shared.open(url)};return
  };decisionHandler(.allow)
 }
 func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
  if let url=navigationAction.request.url, ["https","http","roblox"].contains(url.scheme ?? ""){UIApplication.shared.open(url)};return nil
 }
}
`);
 put(d+'/Gitphone/Info.plist',`<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>CFBundleDevelopmentRegion</key><string>pl</string><key>CFBundleDisplayName</key><string>Gitphone</string><key>CFBundleExecutable</key><string>$(EXECUTABLE_NAME)</string><key>CFBundleIdentifier</key><string>$(PRODUCT_BUNDLE_IDENTIFIER)</string><key>CFBundleName</key><string>Gitphone</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>1.5</string><key>CFBundleVersion</key><string>150</string><key>LSRequiresIPhoneOS</key><true/><key>UILaunchScreen</key><dict/><key>UISupportedInterfaceOrientations</key><array><string>UIInterfaceOrientationPortrait</string><string>UIInterfaceOrientationLandscapeLeft</string><string>UIInterfaceOrientationLandscapeRight</string></array><key>NSPhotoLibraryUsageDescription</key><string>Wybierz zdjęcia do Gitphone.</string><key>NSCameraUsageDescription</key><string>Zrób zdjęcie w Gitphone.</string></dict></plist>`);
 web(d+'/Gitphone');asset(d+'/Gitphone/Assets.xcassets/AppIcon.appiconset/icon.png','telefon-icon.png');
 put(d+'/Gitphone/Assets.xcassets/Contents.json','{"info":{"author":"xcode","version":1}}');
 put(d+'/Gitphone/Assets.xcassets/AppIcon.appiconset/Contents.json','{"images":[{"filename":"icon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}');
 put(d+'/Gitphone.xcodeproj/project.pbxproj',`// !$*UTF8*$!
{
 archiveVersion = 1; classes = {}; objectVersion = 56;
 objects = {
 ${id}01 = {isa=PBXProject; buildConfigurationList=${id}02; compatibilityVersion="Xcode 14.0"; developmentRegion=pl; hasScannedForEncodings=0; knownRegions=(pl,Base); mainGroup=${id}03; productRefGroup=${id}04; projectDirPath=""; projectRoot=""; targets=(${id}05);};
 ${id}02 = {isa=XCConfigurationList; buildConfigurations=(${id}10,${id}11); defaultConfigurationIsVisible=0; defaultConfigurationName=Release;};
 ${id}03 = {isa=PBXGroup; children=(${id}06,${id}04); sourceTree="<group>";};
 ${id}04 = {isa=PBXGroup; children=(${id}07); name=Products; sourceTree="<group>";};
 ${id}05 = {isa=PBXNativeTarget; buildConfigurationList=${id}08; buildPhases=(${id}20,${id}21); buildRules=(); dependencies=(); name=Gitphone; productName=Gitphone; productReference=${id}07; productType="com.apple.product-type.application";};
 ${id}06 = {isa=PBXGroup; path=Gitphone; children=(${id}30,${id}31,${id}32,${id}33); sourceTree="<group>";};
 ${id}07 = {isa=PBXFileReference; explicitFileType=wrapper.application; path=Gitphone.app; sourceTree=BUILT_PRODUCTS_DIR;};
 ${id}08 = {isa=XCConfigurationList; buildConfigurations=(${id}12,${id}13); defaultConfigurationIsVisible=0; defaultConfigurationName=Release;};
 ${id}10 = {isa=XCBuildConfiguration; name=Debug; buildSettings={SDKROOT=iphoneos; IPHONEOS_DEPLOYMENT_TARGET=15.0;};};
 ${id}11 = {isa=XCBuildConfiguration; name=Release; buildSettings={SDKROOT=iphoneos; IPHONEOS_DEPLOYMENT_TARGET=15.0;};};
 ${id}12 = {isa=XCBuildConfiguration; name=Debug; buildSettings={INFOPLIST_FILE=Gitphone/Info.plist; PRODUCT_BUNDLE_IDENTIFIER=pl.gitphone.app; PRODUCT_NAME=Gitphone; SWIFT_VERSION=5.0; ASSETCATALOG_COMPILER_APPICON_NAME=AppIcon; TARGETED_DEVICE_FAMILY="1,2";};};
 ${id}13 = {isa=XCBuildConfiguration; name=Release; buildSettings={INFOPLIST_FILE=Gitphone/Info.plist; PRODUCT_BUNDLE_IDENTIFIER=pl.gitphone.app; PRODUCT_NAME=Gitphone; SWIFT_VERSION=5.0; ASSETCATALOG_COMPILER_APPICON_NAME=AppIcon; TARGETED_DEVICE_FAMILY="1,2";};};
 ${id}20 = {isa=PBXSourcesBuildPhase; buildActionMask=2147483647; files=(${id}40); runOnlyForDeploymentPostprocessing=0;};
 ${id}21 = {isa=PBXResourcesBuildPhase; buildActionMask=2147483647; files=(${id}41,${id}42); runOnlyForDeploymentPostprocessing=0;};
 ${id}30 = {isa=PBXFileReference; lastKnownFileType=sourcecode.swift; path=App.swift; sourceTree="<group>";};
 ${id}31 = {isa=PBXFileReference; lastKnownFileType=text.html; path=index.html; sourceTree="<group>";};
 ${id}32 = {isa=PBXFileReference; lastKnownFileType=folder.assetcatalog; path=Assets.xcassets; sourceTree="<group>";};
 ${id}33 = {isa=PBXFileReference; lastKnownFileType=text.plist.xml; path=Info.plist; sourceTree="<group>";};
 ${id}40 = {isa=PBXBuildFile; fileRef=${id}30;};
 ${id}41 = {isa=PBXBuildFile; fileRef=${id}31;};
 ${id}42 = {isa=PBXBuildFile; fileRef=${id}32;};
 }; rootObject=${id}01;
}
`);
}
console.log('Prepared',platform,root);
