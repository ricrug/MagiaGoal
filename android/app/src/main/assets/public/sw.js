/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "6f620b635a0d7d6bad2d4d28fc51b729"
  }, {
    "url": "pwa-512x512.png",
    "revision": "c05e1d52c754fa97ef749352981cb77b"
  }, {
    "url": "pwa-192x192.png",
    "revision": "52cc65977a92e396b25b5653f8f2c5f6"
  }, {
    "url": "index.html",
    "revision": "20371e8d31653a493e8ed58e3a023115"
  }, {
    "url": "icon.svg",
    "revision": "b2f34ed68123dc575279df3c266a751f"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "79c65599da5952768449684f364ba000"
  }, {
    "url": "src/assets/images/arena_nubiluna_citadel.jpg",
    "revision": "06a34edecc85c3a6bbda8ddd29d97214"
  }, {
    "url": "src/assets/images/arena_fontearsa_colosseum.jpg",
    "revision": "72c2eef0baabbcad8ae280fd5e6e8eb9"
  }, {
    "url": "src/assets/images/arena_chiararocca_crystal.jpg",
    "revision": "5518f0efe9870312485fbc7c46de4106"
  }, {
    "url": "src/assets/images/arena_altea_sky.jpg",
    "revision": "23994a8efa5e188f77d87704c6e77d88"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/index-DT4MBeRM.css",
    "revision": null
  }, {
    "url": "assets/index-Cm7e-zgJ.js",
    "revision": null
  }, {
    "url": "assets/arena_nubiluna_citadel-CIn2v6VK.jpg",
    "revision": null
  }, {
    "url": "assets/arena_fontearsa_colosseum--nDWCvh6.jpg",
    "revision": null
  }, {
    "url": "assets/arena_chiararocca_crystal-BwiMhSD4.jpg",
    "revision": null
  }, {
    "url": "assets/arena_altea_sky-wbw2UH97.jpg",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "79c65599da5952768449684f364ba000"
  }, {
    "url": "icon.svg",
    "revision": "b2f34ed68123dc575279df3c266a751f"
  }, {
    "url": "pwa-192x192.png",
    "revision": "52cc65977a92e396b25b5653f8f2c5f6"
  }, {
    "url": "pwa-512x512.png",
    "revision": "c05e1d52c754fa97ef749352981cb77b"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "6f620b635a0d7d6bad2d4d28fc51b729"
  }, {
    "url": "manifest.webmanifest",
    "revision": "4746fd3c88f034133adeb4d5d53c914d"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
