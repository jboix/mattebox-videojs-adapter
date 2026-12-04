#!/usr/bin/env bash
# Generates the streams the browser tests and the demo play. The output is
# committed, so the tests need no ffmpeg and no network. Run it again only to
# change the streams: `pnpm run fixtures`.
#
# Two codec flavors of the same content: H.264 and AAC for Firefox and WebKit,
# VP9 and Opus because Playwright's Chromium has no H.264 decoder. Each flavor
# is 48 s of CMAF in 2 s segments: three video renditions, English and French
# audio, and one WebVTT rendition that every subtitle track shares.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/test/fixtures/streams"
DURATION=48
SEGMENT=2
COUNT=$((DURATION / SEGMENT))
RATE=24

command -v ffmpeg >/dev/null || { echo "ffmpeg is required to generate the streams"; exit 1; }

rm -rf "$OUT"
mkdir -p "$OUT"

# The codec string of an encode, read from a one second DASH pass, so the
# CODECS attribute of the master playlist is the real one.
codec_of() { # input-args... -- encoder-args...
  local tmp
  tmp=$(mktemp -d)
  ffmpeg -y -loglevel error "$@" -t 1 -f dash -dash_segment_type mp4 "$tmp/probe.mpd"
  grep -o 'codecs="[^"]*"' "$tmp/probe.mpd" | head -1 | sed 's/codecs="//;s/"//'
  rm -rf "$tmp"
}

hls() { # dir name input-and-encoder-args...
  local dir=$1 name=$2
  shift 2
  ffmpeg -y -loglevel error "$@" -t "$DURATION" \
    -f hls -hls_time "$SEGMENT" -hls_playlist_type vod -hls_segment_type fmp4 \
    -hls_fmp4_init_filename "init-$name.mp4" \
    -hls_segment_filename "$dir/seg-$name-%03d.m4s" \
    "$dir/$name.m3u8"
}

# `testsrc` is a still pattern with a running counter, so each rendition is a
# few kilobits per second. The key frame distance is the segment length.
video() { # dir name size encoder-args...
  local dir=$1 name=$2 size=$3
  shift 3
  local input=(-f lavfi -i "testsrc=size=$size:rate=$RATE")
  local encode=(-pix_fmt yuv420p -g $((RATE * SEGMENT)) -keyint_min $((RATE * SEGMENT)) "$@")
  hls "$dir" "$name" "${input[@]}" "${encode[@]}"
  codec_of "${input[@]}" "${encode[@]}"
}

audio() { # dir name frequency encoder-args...
  local dir=$1 name=$2 frequency=$3
  shift 3
  hls "$dir" "$name" -f lavfi -i "sine=frequency=$frequency:sample_rate=48000" -ac 1 "$@"
}

# One WebVTT segment per media segment. Each has its own X-TIMESTAMP-MAP and
# cue times that start at 0, as a packager writes them.
subtitles() { # dir
  local dir=$1
  {
    echo "#EXTM3U"
    echo "#EXT-X-VERSION:7"
    echo "#EXT-X-TARGETDURATION:$SEGMENT"
    echo "#EXT-X-MEDIA-SEQUENCE:0"
    echo "#EXT-X-PLAYLIST-TYPE:VOD"
    for i in $(seq 0 $((COUNT - 1))); do
      printf "#EXTINF:%d.000000,\nseg-sub-%03d.vtt\n" "$SEGMENT" "$i"
    done
    echo "#EXT-X-ENDLIST"
  } > "$dir/subs.m3u8"
  for i in $(seq 0 $((COUNT - 1))); do
    printf "WEBVTT\nX-TIMESTAMP-MAP=LOCAL:00:00:00.000,MPEGTS:%d\n\n00:00:00.200 --> 00:00:01.800 align:center\ncue %d\n" \
      $((i * SEGMENT * 90000)) "$i" > "$dir/$(printf 'seg-sub-%03d.vtt' "$i")"
  done
}

SUB='#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs"'
AUD='#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aud"'

variants() { # low mid top astring
  cat <<EOF
#EXT-X-STREAM-INF:BANDWIDTH=150000,RESOLUTION=320x180,CODECS="$1,$4",AUDIO="aud",SUBTITLES="subs"
low.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=300000,RESOLUTION=480x270,CODECS="$2,$4",AUDIO="aud",SUBTITLES="subs"
mid.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=600000,RESOLUTION=640x360,CODECS="$3,$4",AUDIO="aud",SUBTITLES="subs"
top.m3u8
EOF
}

masters() { # dir low mid top astring
  local dir=$1 low=$2 mid=$3 top=$4 astring=$5
  # Three subtitle tracks, two audio tracks, three renditions.
  cat > "$dir/master.m3u8" <<EOF
#EXTM3U
#EXT-X-VERSION:7
#EXT-X-INDEPENDENT-SEGMENTS
$SUB,NAME="English",LANGUAGE="en",AUTOSELECT=YES,URI="subs.m3u8"
$SUB,NAME="Français",LANGUAGE="fr",AUTOSELECT=YES,URI="subs.m3u8"
$SUB,NAME="Deutsch",LANGUAGE="de",AUTOSELECT=YES,URI="subs.m3u8"
$AUD,NAME="English",LANGUAGE="en",DEFAULT=YES,AUTOSELECT=YES,URI="aud-en.m3u8"
$AUD,NAME="French",LANGUAGE="fr",AUTOSELECT=YES,URI="aud-fr.m3u8"
$(variants "$low" "$mid" "$top" "$astring")
EOF
  # A second source that differs in every list: one subtitle track, one audio
  # track, two renditions. The highest rendition comes first, so a test can
  # tell the order of the manifest from the order of the quality menu.
  cat > "$dir/master-short.m3u8" <<EOF
#EXTM3U
#EXT-X-VERSION:7
#EXT-X-INDEPENDENT-SEGMENTS
$SUB,NAME="English",LANGUAGE="en",AUTOSELECT=YES,URI="subs.m3u8"
$AUD,NAME="English",LANGUAGE="en",DEFAULT=YES,AUTOSELECT=YES,URI="aud-en.m3u8"
$(variants "$low" "$mid" "$top" "$astring" | awk 'NR <= 2 { low[NR] = $0 } NR >= 5 { print } END { print low[1]; print low[2] }')
EOF
  # The accessibility signals: a subtitle track for the deaf and hard of
  # hearing, two forced subtitle tracks and an audio description.
  cat > "$dir/master-accessibility.m3u8" <<EOF
#EXTM3U
#EXT-X-VERSION:7
#EXT-X-INDEPENDENT-SEGMENTS
$SUB,NAME="English",LANGUAGE="en",AUTOSELECT=YES,URI="subs.m3u8"
$SUB,NAME="English (SDH)",LANGUAGE="en",AUTOSELECT=YES,CHARACTERISTICS="public.accessibility.transcribes-spoken-dialog,public.accessibility.describes-music-and-sound",URI="subs.m3u8"
$SUB,NAME="English forced",LANGUAGE="en",AUTOSELECT=YES,FORCED=YES,URI="subs.m3u8"
$SUB,NAME="French forced",LANGUAGE="fr",AUTOSELECT=YES,FORCED=YES,URI="subs.m3u8"
$AUD,NAME="English",LANGUAGE="en",DEFAULT=YES,AUTOSELECT=YES,URI="aud-en.m3u8"
$AUD,NAME="English (AD)",LANGUAGE="en",AUTOSELECT=YES,CHARACTERISTICS="public.accessibility.describes-video",URI="aud-en.m3u8"
$AUD,NAME="French",LANGUAGE="fr",AUTOSELECT=YES,URI="aud-fr.m3u8"
$(variants "$low" "$mid" "$top" "$astring")
EOF
  # A stream without video, for the audio element.
  cat > "$dir/master-audio.m3u8" <<EOF
#EXTM3U
#EXT-X-VERSION:7
#EXT-X-INDEPENDENT-SEGMENTS
#EXT-X-STREAM-INF:BANDWIDTH=24000,CODECS="$astring"
aud-en.m3u8
EOF
}

# Chapters and scrub images for `master.m3u8`, as `master-extras.m3u8`: two
# sprite sheets of six tiles, four seconds each, and three chapters in the
# JSON format of Apple. The last chapter has no duration, so it runs to the end.
extras() { # dir
  local dir=$1
  # -t before -i ends the source at DURATION, so the last sheet is full.
  ffmpeg -y -loglevel error -f lavfi -t "$DURATION" -i "testsrc=size=160x90:rate=$RATE" \
    -vf "select='not(mod(n,$((RATE * 4))))',tile=3x2" -fps_mode vfr -q:v 8 "$dir/thumbs-%d.jpg"
  {
    echo "#EXTM3U"
    echo "#EXT-X-VERSION:7"
    echo "#EXT-X-TARGETDURATION:24"
    echo "#EXT-X-MEDIA-SEQUENCE:1"
    echo "#EXT-X-PLAYLIST-TYPE:VOD"
    echo "#EXT-X-IMAGES-ONLY"
    for i in 1 2; do
      echo "#EXTINF:24.000,"
      echo "#EXT-X-TILES:RESOLUTION=160x90,LAYOUT=3x2,DURATION=4.000"
      echo "thumbs-$i.jpg"
    done
    echo "#EXT-X-ENDLIST"
  } > "$dir/thumbs.m3u8"
  {
    # In the layout of the formatter, which checks this file too.
    echo '['
    for chapter in '1 0 Opening' '2 16 Middle'; do
      set -- $chapter
      printf '  {\n    "chapter": %s,\n    "start-time": %s,\n    "duration": 16,\n' "$1" "$2"
      printf '    "titles": [{ "language": "en", "title": "%s" }]\n  },\n' "$3"
    done
    echo '  { "chapter": 3, "start-time": 32, "titles": [{ "language": "en", "title": "Ending" }] }'
    echo ']'
  } > "$dir/chapters.json"
  {
    cat "$dir/master.m3u8"
    echo '#EXT-X-IMAGE-STREAM-INF:BANDWIDTH=8000,RESOLUTION=160x90,CODECS="jpeg",URI="thumbs.m3u8"'
    echo '#EXT-X-SESSION-DATA:DATA-ID="com.apple.hls.chapters",URI="chapters.json"'
  } > "$dir/master-extras.m3u8"
}

# A DASH manifest over the same segments. The audio adaptation sets carry a
# language and no label, as most DASH packagers write them.
dash() { # dir low mid top astring
  local dir=$1 low=$2 mid=$3 top=$4 astring=$5
  local template="timescale=\"1\" duration=\"$SEGMENT\" startNumber=\"0\" initialization=\"init-\$RepresentationID\$.mp4\" media=\"seg-\$RepresentationID\$-\$Number%03d\$.m4s\""
  cat > "$dir/manifest.mpd" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<MPD xmlns="urn:mpeg:dash:schema:mpd:2011" type="static" mediaPresentationDuration="PT${DURATION}S" minBufferTime="PT2S" profiles="urn:mpeg:dash:profile:isoff-live:2011">
  <Period id="0" start="PT0S">
    <AdaptationSet id="0" contentType="video" mimeType="video/mp4" segmentAlignment="true" startWithSAP="1" frameRate="$RATE">
      <SegmentTemplate $template/>
      <Representation id="low" codecs="$low" bandwidth="150000" width="320" height="180"/>
      <Representation id="mid" codecs="$mid" bandwidth="300000" width="480" height="270"/>
      <Representation id="top" codecs="$top" bandwidth="600000" width="640" height="360"/>
    </AdaptationSet>
    <AdaptationSet id="1" contentType="audio" mimeType="audio/mp4" lang="en" segmentAlignment="true" startWithSAP="1">
      <SegmentTemplate $template/>
      <Representation id="aud-en" codecs="$astring" bandwidth="24000" audioSamplingRate="48000"/>
    </AdaptationSet>
    <AdaptationSet id="2" contentType="audio" mimeType="audio/mp4" lang="fr" segmentAlignment="true" startWithSAP="1">
      <SegmentTemplate $template/>
      <Representation id="aud-fr" codecs="$astring" bandwidth="24000" audioSamplingRate="48000"/>
    </AdaptationSet>
  </Period>
</MPD>
EOF
  # The same manifest with a second audio track that has no language and no label.
  sed 's/ lang="fr"//' "$dir/manifest.mpd" > "$dir/manifest-unnamed.mpd"
}

flavor() { # name astring audio-encoder-args... -- video-encoder-args...
  local name=$1 astring=$2
  shift 2
  local aenc=() venc=()
  while [ "$1" != "--" ]; do aenc+=("$1"); shift; done
  shift
  venc=("$@")
  local dir="$OUT/$name"
  mkdir -p "$dir"
  local low mid top
  low=$(video "$dir" low 320x180 "${venc[@]}")
  mid=$(video "$dir" mid 480x270 "${venc[@]}")
  top=$(video "$dir" top 640x360 "${venc[@]}")
  audio "$dir" aud-en 440 "${aenc[@]}"
  audio "$dir" aud-fr 520 "${aenc[@]}"
  subtitles "$dir"
  masters "$dir" "$low" "$mid" "$top" "$astring"
  extras "$dir"
  dash "$dir" "$low" "$mid" "$top" "$astring"
}

flavor h264 mp4a.40.2 -c:a aac -b:a 24k -- \
  -c:v libx264 -profile:v baseline -preset veryslow -crf 30 -sc_threshold 0
flavor vp9 opus -c:a libopus -b:a 16k -- \
  -c:v libvpx-vp9 -crf 44 -b:v 0 -deadline good -cpu-used 2

du -sh "$OUT"/*
