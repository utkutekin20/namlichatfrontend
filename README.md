# Namlı Turizm Chat Widget

AI destekli müşteri destek chat widget'ı.

## Kurulum

```bash
npm install
```

## Geliştirme

```bash
npm run dev
```

## Build

```bash
npm run build
```

## iframe Embed Kullanımı

```html
<iframe 
  src="https://yourdomain.com/widget" 
  style="position: fixed; bottom: 0; right: 0; width: 600px; height: 800px; border: none; z-index: 9999; pointer-events: none;"
  allow="microphone"
></iframe>
```

**Not**: iframe'in `pointer-events: none` özelliği sayesinde sadece chatbot alanı tıklanabilir, diğer alanlar web sitesinin normal tıklamalarını engel
mez.