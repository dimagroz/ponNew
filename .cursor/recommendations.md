# These are old recomindations that were given at start of extension. 
# Ignore this file unless asked for specifically

# Backend recommendations

Revisit at the end, after the rest of the product is in. Written when version 1 storage was first copied into PonNew. The form-per-link shape (`link`, `pons`, `cats`, `rating`, `comment`, `hideForm`, `seeker`) is still the right product model. These notes are about the storage machinery around it.

## Original list

1. **Drop the scramble layer.** `shuffle` / `scramble` is a fixed seven-number Caesar shift with the key sitting in the source, so it stops nobody who unpacks the extension. It costs a `structuredClone` plus a full recursive walk on every single read and write, and it makes storage impossible to read in DevTools. This is the single biggest simplification available.

   Later choice: keep Caesar if the goal is glance-hiding in Chrome’s storage viewer, not real secrecy. Dropping it is still the simpler backend.

2. **One record store instead of four parallel structures.** Today a single link touches `allSyms`, its own `hk_...` key, the `cats` index, and the `pons` index — four things that must stay in sync, updated across `addNewForm`, `addCats`, `addToCats`, `remCats`, `removeVal`, and `removeForms2`. Keep the same per-link objects, but one array (or one map) under one key, and build the category/name index in memory when Choose/Hide need it. At a few hundred links that is instant, deleting becomes a filter, and the whole class of index-desync bugs disappears.

3. **There is a live bug in that index.** `remCats` calls `removeVal(catsdic[cat], form.symId)` without checking that `catsdic[cat]` exists. If the index and the records ever drift apart, deleting throws. Recommendation 2 removes the function entirely.

4. **Delete the dual local/sync storage machinery.** `decideStore`, `breakUpKeys`, `syncKeys` / `localKeys` / `moveKeys`, `switchStorage`, `checkStorage`, `moveUserData`, and the `inLocal` / `inSync` flags exist only to support a sync toggle the notes already say to remove. Using `chrome.storage.local` everywhere deletes all of it. This is the current mess: `userSettings` / `userPswd` still always go to sync; forms follow `storageSetType`.

5. **Use the promise API.** In Manifest V3, `chrome.storage.local.get(key)` returns a promise. That alone removes `doStorage`, `makeInput`, and the `inner` callback wrapper — the entire plumbing layer becomes `await chrome.storage.local.get(...)`.

6. **Reconsider the URL key.** `getHash` builds `hk_` + a checksum of the letters + a hash of the digits, and `getUrlObj` finds the site name with `url.substring(url.indexOf('.') + 5)`, which assumes the domain ends in four characters like `.com/`. A `.io/` or `.co.uk/` URL slices in the wrong place, and a plain checksum means two different links can collide onto one key and silently overwrite each other. The normalized URL string works fine as the key and is readable. `hk_` was also for sync item-size limits; local-only does not need it.

7. **Rename on the way through.** `setDefualt`, `removeForms2`, `Chcks`, and `pons` / `cats` are worth fixing while the code is being touched anyway. `pons` in particular means nothing to anyone reading it later.

## Still true

Do not change the logical record (one object per link, skip ranges on `seeker`). Change how those records are stored and indexed, and drop the sync/local/scramble plumbing, when this pass is done.
