export function renderPicture(face, word) {
  const { image } = word;
  if (image.startsWith('#')) {
    face.style.backgroundColor = image;
    face.classList.add('colour');
  } else if (image.startsWith('@')) {
    const img = document.createElement('img');
    img.src = './art/' + image.slice(1) + '.svg';
    img.alt = '';
    face.append(img);
  } else if (image.startsWith('=')) {
    const shape = document.createElement('span');
    shape.className = 'shape ' + image.slice(1);
    face.append(shape);
  } else {
    face.classList.add('emoji');
    face.textContent = image;
  }
}
