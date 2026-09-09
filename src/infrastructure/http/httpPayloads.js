export function queryString(parameters) {
  const query = new URLSearchParams();
  Object.entries(parameters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  });
  const serialized = query.toString();
  return serialized ? `?${serialized}` : "";
}

export function imageMultipart(data, images = []) {
  const formData = new FormData();
  formData.append("data", new Blob([JSON.stringify(data)], { type: "application/json" }));
  Array.from(images || []).forEach((image) => formData.append("images", image));
  return formData;
}

export function castingMultipart(data, media = {}) {
  const formData = new FormData();
  formData.append("data", new Blob([JSON.stringify(data)], { type: "application/json" }));
  if (media.headshot) formData.append("headshot", media.headshot);
  if (media.fullBodyPhoto) formData.append("fullBodyPhoto", media.fullBodyPhoto);
  if (media.profilePhoto) formData.append("profilePhoto", media.profilePhoto);
  Array.from(media.additionalPhotos || []).forEach((photo) => formData.append("additionalPhotos", photo));
  if (media.reel) formData.append("reel", media.reel);
  return formData;
}

export function portfolioMultipart(data, mediaFiles = []) {
  const formData = new FormData();
  formData.append("data", new Blob([JSON.stringify(data)], { type: "application/json" }));
  Array.from(mediaFiles || []).forEach((file) => formData.append("mediaFiles", file));
  return formData;
}
