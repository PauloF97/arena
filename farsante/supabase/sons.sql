-- O balde das imagens do painel passa a aceitar também os sons trocados no painel.
update storage.buckets set allowed_mime_types = array['image/webp','image/jpeg','image/png','audio/mpeg','audio/mp4','audio/ogg','audio/wav']
where id = 'jogatana-capas';
