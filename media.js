'use strict';

// Standardise short voice clips before upload. The Worker accepts only mono 16 kHz PCM.
async function voiceData(file) {
  if (file.size > 4_000_000) throw new Error('Выберите короткую запись до 4 МБ.');
  const Context = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Context) throw new Error('Откройте приложение в браузере с поддержкой аудио.');
  const audio = await new Context(1,1,16000).decodeAudioData(await file.arrayBuffer());
  if (audio.duration > 20.5 || audio.duration < 0.4) throw new Error('Нужна запись длиной от 1 до 20 секунд.');
  const frames = Math.min(320000,audio.length);
  const buffer = new ArrayBuffer(44 + frames*2);
  const data = new DataView(buffer);
  const title = (offset,code) => [...code].forEach((letter,i) => data.setUint8(offset+i,letter.charCodeAt(0)));
  title(0,'RIFF');
  data.setUint32(4,buffer.byteLength-8,true);
  title(8,'WAVEfmt ');
  data.setUint32(16,16,true);
  data.setUint16(20,1,true);
  data.setUint16(22,1,true);
  data.setUint32(24,16000,true);
  data.setUint32(28,32000,true);
  data.setUint16(32,2,true);
  data.setUint16(34,16,true);
  title(36,'data');
  data.setUint32(40,frames*2,true);
  const samples = audio.getChannelData(0);
  let peak = 0;
  for (let i=0;i<frames;i++) {
    peak = Math.max(peak,Math.abs(samples[i]));
    data.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);
  }
  if (peak < 0.005) throw new Error('Почти ничего не слышно. Поднесите микрофон ближе и повторите.');
  return new Blob([buffer],{type:'audio/wav'});
}

async function photoData(file) {
  if (file.size > 16_000_000) throw new Error('Выберите фотографию до 16 МБ.');
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode();
    const scale = Math.min(1,960/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth*scale);
    canvas.height = Math.round(img.naturalHeight*scale);
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    for (const quality of [0.83,0.64,0.45]) {
      const jpeg = await new Promise(resolve => canvas.toBlob(resolve,'image/jpeg',quality));
      if (jpeg && jpeg.size <= 450000) return jpeg;
    }
    throw new Error('Фотография слишком большая. Попробуйте снять одну полку.');
  } finally { URL.revokeObjectURL(img.src); }
}

(() => {
  const panel = byId('media-dialog');
  const picker = byId('media-file');
  const camera = byId('take-photo');
  const choose = byId('choose'), record = byId('record'), send = byId('recognize');
  const aud = byId('audio-preview'), img = byId('photo-preview'), result = byId('media-result');
  const transcript = byId('transcript');
  const status = text => message('media-status',text);
  const canRecord = Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  let mode, data, previewURL, stream, recorder, timer, controller, operation = 0;
  function stopMic() {
    clearInterval(timer);
    if (recorder?.state === 'recording') recorder.stop();
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    recorder = null;
  }
  function clearFile() {
    data = null;
    aud.pause();
    aud.removeAttribute('src');
    aud.load();
    img.removeAttribute('src');
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = '';
    img.hidden = aud.hidden = send.hidden = result.hidden = true;
    transcript.value = picker.value = '';
  }
  function reset() {
    operation++;
    controller?.abort();
    stopMic();
    clearFile();
    status('');
    choose.disabled = camera.disabled = record.disabled = send.disabled = false;
    choose.hidden = false;
    camera.hidden = mode !== 'photo' || !matchMedia('(pointer:coarse)').matches;
    record.classList.remove('recording');
    record.hidden = mode === 'photo' || !canRecord;
    record.textContent = 'Начать запись';
  }
  function open(type) {
    mode = type;
    reset();
    const photo = mode === 'photo';
    byId('media-title').textContent = photo ? 'Продукты по фото' : 'Голосовой ввод';
    byId('media-info').textContent = photo ?
      'Сфотографируйте полку при хорошем освещении или выберите снимок из галереи.' :
      (canRecord ? 'Назовите продукты по очереди. Запись остановится через 20 секунд.' :
        'Микрофон здесь недоступен. Выберите аудиофайл до 20 секунд или откройте приложение в браузере.');
    picker.accept = photo ? 'image/*' : 'audio/*';
    choose.textContent = photo ? 'Выбрать фотографию' : 'Выбрать аудиофайл';
    panel.showModal();
    telegram?.BackButton?.show();
  }
  byId('photo').onclick = () => open('photo');
  byId('voice').onclick = () => open('voice');
  byId('close-media').onclick = () => panel.close();
  panel.onclose = () => {
    reset();
    if (current === 'home') telegram?.BackButton?.hide();
  };
  window.addEventListener('pagehide',() => {if (panel.open) panel.close(); reset();});
  document.addEventListener('visibilitychange',() => { if (document.hidden && recorder) stopMic(); });
  camera.onclick = () => { picker.setAttribute('capture','environment'); picker.value=''; picker.click(); };
  choose.onclick = () => { picker.removeAttribute('capture'); picker.value = ''; picker.click(); };
  picker.onchange = () => { if (picker.files[0]) prepare(picker.files[0]); };
  async function prepare(file) {
    reset();
    const id = operation;
    status('Готовим файл…');
    try {
      const blob = await (mode === 'photo' ? photoData(file) : voiceData(file));
      if (id !== operation) return;
      data = blob;
      const element = mode === 'photo' ? img : aud;
      element.src = previewURL = URL.createObjectURL(blob);
      element.hidden = send.hidden = false;
      status('');
    } catch (e) {
      if (id === operation) status(e.name === 'Error' ? e.message : 'Не удалось прочитать файл. Выберите другой формат.');
    }
  }
  record.onclick = async () => {
    if (recorder) { stopMic(); return; }
    reset();
    const id = operation;
    record.disabled = choose.disabled = true;
    try {
      const mic = await navigator.mediaDevices.getUserMedia({audio:true});
      if (operation !== id || !panel.open || document.hidden) {
        mic.getTracks().forEach(t => t.stop());
        if (operation === id) reset();
        return;
      }
      stream = mic;
      const parts = [];
      const active = recorder = new MediaRecorder(stream);
      active.ondataavailable = event => { if (event.data.size) parts.push(event.data); };
      active.onstop = () => {
        if (operation === id) prepare(new Blob(parts,{type:active.mimeType}));
      };
      active.start();
      const start = Date.now();
      record.disabled = false;
      record.classList.add('recording');
      record.textContent = 'Остановить · 0 с';
      timer = setInterval(() => {
        const elapsed = Math.floor((Date.now()-start)/1000);
        if (elapsed >= 20) stopMic();
        else record.textContent = 'Остановить · ' + elapsed + ' с';
      },200);
    } catch {
      if (id !== operation) return;
      reset();
      status('Нет доступа к микрофону. Проверьте разрешение в Telegram или браузере либо выберите аудиофайл.');
    }
  };
  send.onclick = async () => {
    if (!data) return;
    aud.pause();
    const id = ++operation;
    const abort = controller = new AbortController();
    const timeout = setTimeout(() => abort.abort(),55000);
    send.disabled = camera.disabled = choose.disabled = record.disabled = true;
    status(mode === 'photo' ? 'Ищем продукты на снимке…' : 'Распознаём речь…');
    try {
      const response = await fetch('https://family-menu-input.artem-family-menu.workers.dev/' + mode,
        {method:'POST',body:data,signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      const payload = await response.json();
      if (id !== operation) return;
      if (response.status === 429) {
        status(payload.error === 'day' ? 'Достигнут дневной лимит. Введите продукты вручную.' : 'Слишком много попыток. Повторите через минуту.');
      } else if (!response.ok) status('Сервис распознавания недоступен. Повторите позже или введите продукты вручную.');
      else if (!payload.text) status('Не удалось определить продукты. Попробуйте ещё раз.');
      else {
        transcript.value = payload.text;
        send.hidden = true;
        result.hidden = false;
        status('Проверьте названия. Распознавание может ошибаться.');
        byId('add-items').scrollIntoView({block:'nearest'});
      }
    } catch {
      if (id === operation) status('Нет ответа от сервиса. Попробуйте ещё раз или используйте текстовый ввод.');
    } finally {
      clearTimeout(timeout);
      if (id === operation) send.disabled = camera.disabled = choose.disabled = record.disabled = false;
    }
  };
  byId('add-items').onclick = () => {
    const addition = transcript.value.trim();
    if (!addition) { transcript.focus(); return; }
    const value = [input.value.trim(),addition].filter(Boolean).join('\n');
    if (value.length > input.maxLength) { status('Сократите список до 2500 символов.'); return; }
    input.value = value;
    preview();
    panel.close();
  };
})();
