(function() {
    'use strict';
    
    const blocked = [
        '/Sessions/Playing/Started',
        '/Sessions/Playing/Progress', 
        '/Sessions/Playing/Stopped',
        '/Sessions/Playing'
    ];

    // Override ApiClient if available
    const patchApiClient = () => {
        const api = window.ApiClient;
        if (!api) return false;
        
        const noop = () => (console.log('QuietWatch: Blocked playback report'), Promise.resolve());
        
        api.reportPlaybackStart = noop;
        api.reportPlaybackProgress = noop;
        api.reportPlaybackStopped = noop;
        
        // Some versions use a generic reportPlayback method
        if (api.reportPlayback) {
            const orig = api.reportPlayback.bind(api);
            api.reportPlayback = function(data) {
                if (data && data.EventName && /Start|Progress|Stop/i.test(data.EventName)) {
                    return noop();
                }
                return orig(data);
            };
        }
        
        console.log('QuietWatch: ApiClient reporting disabled.');
        return true;
    };

    // Intercept fetch as fallback
    const origFetch = window.fetch;
    window.fetch = function(url, options) {
        const urlStr = url.toString();
        if (blocked.some(b => urlStr.includes(b))) {
            console.log('[QuietWatch] Blocked fetch:', urlStr);
            return Promise.resolve(new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
        }
        return origFetch.apply(this, arguments);
    };

    // Intercept XMLHttpRequest as fallback
    const origOpen = XMLHttpRequest.prototype.open;
    const origSend = XMLHttpRequest.prototype.send;
    
    XMLHttpRequest.prototype.open = function(method, url) {
        this._qwUrl = url;
        return origOpen.apply(this, arguments);
    };
    
    XMLHttpRequest.prototype.send = function(body) {
        if (this._qwUrl && blocked.some(b => this._qwUrl.includes(b))) {
            console.log('[QuietWatch] Blocked XHR:', this._qwUrl);
            // Fake a successful response without sending
            const self = this;
            setTimeout(() => {
                Object.defineProperty(self, 'readyState', { value: 4, writable: false });
                Object.defineProperty(self, 'status', { value: 200, writable: false });
                Object.defineProperty(self, 'responseText', { value: '{}', writable: false });
                if (self.onreadystatechange) self.onreadystatechange();
                if (self.onload) self.onload();
            }, 0);
            return;
        }
        return origSend.apply(this, arguments);
    };

    // Try to patch ApiClient immediately and also retry
    if (!patchApiClient()) {
        const interval = setInterval(() => {
            if (patchApiClient()) clearInterval(interval);
        }, 500);
        setTimeout(() => clearInterval(interval), 10000);
    }

    console.log('QuietWatch active. Playback history will not be saved.');
})();
