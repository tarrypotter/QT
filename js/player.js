/* 큐티노트 ver2 — 재생기(유튜브 / 음성) 공통 인터페이스
   화면(스크립트)은 이 인터페이스만 알면 됩니다. */
window.QTPlayer = (function () {
  'use strict';

  var mode = null;            // 'youtube' | 'audio'
  var yt = null;
  var audio = null;
  var timer = null;
  var handlers = {};
  var ready = false;
  var lastPlaying = false;
  var rate = 1;
  var knownDuration = 0;
  var pendingSeek = null;

  function emitTime() {
    if (!handlers.onTime) return;
    var t = getTime();
    var d = getDuration();
    var p = isPlaying();
    if (p !== lastPlaying) {
      lastPlaying = p;
      if (handlers.onState) handlers.onState(p);
    }
    handlers.onTime(t, d);
  }

  function startTimer() {
    stopTimer();
    timer = setInterval(emitTime, 100); /* 멀티노트처럼 0.1초마다 확인 */
  }
  function stopTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function loadYouTubeApi(cb) {
    if (window.YT && window.YT.Player) return cb();
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (typeof prev === 'function') { try { prev(); } catch (e) {} }
      cb();
    };
    if (!document.getElementById('yt-iframe-api')) {
      var s = document.createElement('script');
      s.id = 'yt-iframe-api';
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = function () {
        if (handlers.onError) handlers.onError('유튜브 재생기를 불러오지 못했어요. 네트워크를 확인하거나 유튜브에서 직접 열어 주세요.');
      };
      document.head.appendChild(s);
    }
  }

  function mount(host, sermon, h) {
    destroy();
    handlers = h || {};
    ready = false;
    lastPlaying = false;
    rate = 1;

    if (sermon.source_type === 'audio' && sermon.media_url) {
      mode = 'audio';
      knownDuration = 0;
      pendingSeek = null;
      host.innerHTML = '<div class="player-empty"><span class="mark" aria-hidden="true">♫</span><p>음성 설교 · 스크립트를 누르면 그 지점으로 이동해요.</p></div>';
      audio = new Audio();
      audio.preload = 'metadata';
      audio.src = sermon.media_url;
      audio.addEventListener('loadedmetadata', function () { ready = true; flushPendingSeek(); emitTime(); });
      audio.addEventListener('durationchange', function () { rememberDuration(); emitTime(); });
      audio.addEventListener('loadeddata', function () { rememberDuration(); emitTime(); });
      audio.addEventListener('canplay', function () { ready = true; flushPendingSeek(); emitTime(); });
      audio.addEventListener('timeupdate', emitTime);
      audio.addEventListener('seeked', emitTime);
      audio.addEventListener('playing', function () { if (handlers.onState) handlers.onState(true); emitTime(); });
      audio.addEventListener('play', function () { if (handlers.onState) handlers.onState(true); });
      audio.addEventListener('pause', function () { if (handlers.onState) handlers.onState(false); });
      audio.addEventListener('ended', function () { if (handlers.onState) handlers.onState(false); });
      audio.addEventListener('error', function () {
        if (handlers.onError) handlers.onError('음성 파일을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.');
      });
      startTimer();
      emitTime();
      return;
    }

    /* 1.8.7: 음성 파일 없이 스크립트만 올린 설교(음성 주소 없음)는 재생기를 띄우지 않아요. */
    if (sermon.source_type === 'audio' && !sermon.media_url) {
      mode = null;
      host.innerHTML = '';
      return;
    }

    if (sermon.videoId) {
      mode = 'youtube';
      host.innerHTML = '<div class="frame"><div id="ytPlayer"></div></div>';
      loadYouTubeApi(function () {
        if (mode !== 'youtube' || !document.getElementById('ytPlayer')) return;
        yt = new window.YT.Player('ytPlayer', {
          videoId: sermon.videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            rel: 0, playsinline: 1, modestbranding: 1, origin: location.origin
          },
          events: {
            onReady: function () { ready = true; emitTime(); },
            onStateChange: function (e) {
              var p = e.data === 1;
              if (handlers.onState) handlers.onState(p);
              emitTime();
            },
            onError: function () {
              if (handlers.onError) handlers.onError('이 영상은 앱 안에서 재생할 수 없어요. 유튜브에서 직접 열어 주세요.');
            }
          }
        });
        startTimer();
      });
      startTimer();
      return;
    }

    mode = null;
  }

  function destroy() {
    stopTimer();
    if (yt) { try { yt.destroy(); } catch (e) {} yt = null; }
    if (audio) {
      try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (e) {}
      audio = null;
    }
    mode = null;
    ready = false;
    knownDuration = 0;
    pendingSeek = null;
  }

  function getTime() {
    if (mode === 'youtube') {
      try { return (yt && yt.getCurrentTime) ? yt.getCurrentTime() || 0 : 0; } catch (e) { return 0; }
    }
    if (mode === 'audio' && audio) return audio.currentTime || 0;
    return 0;
  }

  function rememberDuration() {
    if (!audio) return;
    try {
      if (isFinite(audio.duration) && audio.duration > 0) knownDuration = audio.duration;
    } catch (e) {}
  }

  function flushPendingSeek() {
    if (!audio || pendingSeek === null) return;
    var t = pendingSeek;
    pendingSeek = null;
    try { audio.currentTime = t; } catch (e) {}
  }

  function getDuration() {
    if (mode === 'youtube') {
      try { return (yt && yt.getDuration) ? yt.getDuration() || 0 : 0; } catch (e) { return 0; }
    }
    if (mode === 'audio' && audio) {
      try {
        if (isFinite(audio.duration) && audio.duration > 0) { knownDuration = audio.duration; return audio.duration; }
        /* 스트림처럼 duration이 Infinity/NaN인 경우에도 seekable로 총 길이를 알아낸다 */
        var sk = audio.seekable;
        if (sk && sk.length) {
          var end = sk.end(sk.length - 1);
          if (isFinite(end) && end > 0) { knownDuration = end; return end; }
        }
      } catch (e) {}
      return knownDuration || 0;
    }
    return 0;
  }

  function isPlaying() {
    if (mode === 'youtube') {
      try { return !!(yt && yt.getPlayerState && yt.getPlayerState() === 1); } catch (e) { return false; }
    }
    if (mode === 'audio' && audio) return !audio.paused && !audio.ended;
    return false;
  }

  function play() {
    if (mode === 'youtube') { try { yt && yt.playVideo && yt.playVideo(); } catch (e) {} }
    if (mode === 'audio' && audio) { audio.play().catch(function () {}); }
  }

  function pause() {
    if (mode === 'youtube') { try { yt && yt.pauseVideo && yt.pauseVideo(); } catch (e) {} }
    if (mode === 'audio' && audio) { audio.pause(); }
  }

  function toggle() { isPlaying() ? pause() : play(); }

  function seek(t, autoplay) {
    t = Math.max(0, Number(t) || 0);
    if (mode === 'youtube') {
      try {
        if (yt && yt.seekTo) yt.seekTo(t, true);
        if (autoplay) yt && yt.playVideo && yt.playVideo();
      } catch (e) {}
      emitTime();
      return;
    }
    if (mode === 'audio' && audio) {
      try {
        if (audio.readyState < 1) pendingSeek = t;
        else audio.currentTime = t;
        if (autoplay) audio.play().catch(function () {});
      } catch (e) {
        pendingSeek = t;
        try { if (autoplay) audio.play().catch(function () {}); } catch (e2) {}
      }
      emitTime();
    }
  }

  function setRate(r) {
    rate = Number(r) || 1;
    if (mode === 'youtube') { try { yt && yt.setPlaybackRate && yt.setPlaybackRate(rate); } catch (e) {} }
    if (mode === 'audio' && audio) { try { audio.playbackRate = rate; } catch (e) {} }
  }

  function hasPlayer() { return mode !== null; }
  function kind() { return mode; }

  return {
    mount: mount, destroy: destroy, play: play, pause: pause, toggle: toggle,
    seek: seek, setRate: setRate, getTime: getTime, getDuration: getDuration,
    isPlaying: isPlaying, hasPlayer: hasPlayer, kind: kind
  };
})();
