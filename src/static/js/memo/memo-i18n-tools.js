// New editor, navigation, and sync chrome. English phrases are stable keys.

// Each row supplies en / es / fr / de / zh; no runtime translation service.

MemoI18n.addMessages([
  // Proposals banner (memo-chats.js renderBanner)
  ['1 proposal from {name}','1 propuesta de {name}','1 proposition de {name}','1 Vorschlag von {name}','来自 {name} 的 1 项提议'],
  ['{count} proposals from {name}','{count} propuestas de {name}','{count} propositions de {name}','{count} Vorschläge von {name}','来自 {name} 的 {count} 项提议'],
  ['{count} proposals from {name} and {others} more','{count} propuestas de {name} y {others} más','{count} propositions de {name} et {others} autres','{count} Vorschläge von {name} und {others} weiteren','来自 {name} 等 {others} 位的 {count} 项提议'],
  ['Review','Revisar','Examiner','Ansehen','查看'],
  ['Dismiss','Descartar','Ignorer','Ausblenden','关闭'],

  // Restore: partial or incomplete backup sets merge only (memo-backup-ui.js)
  ['Not every part of this backup set is selected, so it can only be merged: entries are added or updated, and nothing on this device is deleted.','No están seleccionadas todas las partes de esta copia, así que solo se puede combinar: se añaden o actualizan entradas y no se borra nada de este dispositivo.','Toutes les parties de cette sauvegarde ne sont pas sélectionnées : elle ne peut être que fusionnée. Les entrées sont ajoutées ou mises à jour, rien n’est supprimé sur cet appareil.','Nicht alle Teile dieser Sicherung sind ausgewählt, daher kann sie nur zusammengeführt werden: Einträge werden hinzugefügt oder aktualisiert, auf diesem Gerät wird nichts gelöscht.','未选择此备份集的全部部分，因此只能合并：会添加或更新条目，不会删除此设备上的任何内容。'],
  ['This backup does not hold your whole library (it was limited to some pages or dates, or files were missing when it was made), so it can only be merged: entries are added or updated, and nothing on this device is deleted.','Esta copia no contiene toda tu biblioteca (se limitó a algunas páginas o fechas, o faltaban archivos al crearla), así que solo se puede combinar: se añaden o actualizan entradas y no se borra nada de este dispositivo.','Cette sauvegarde ne contient pas toute votre bibliothèque (limitée à certaines pages ou dates, ou des fichiers manquaient lors de sa création) : elle ne peut être que fusionnée. Les entrées sont ajoutées ou mises à jour, rien n’est supprimé sur cet appareil.','Diese Sicherung enthält nicht deine ganze Bibliothek (sie war auf einige Seiten oder Daten beschränkt, oder beim Erstellen fehlten Dateien), daher kann sie nur zusammengeführt werden: Einträge werden hinzugefügt oder aktualisiert, auf diesem Gerät wird nichts gelöscht.','此备份不包含你的完整资料库（仅限部分页面或日期，或创建时缺少文件），因此只能合并：会添加或更新条目，不会删除此设备上的任何内容。'],
  // Desktop: the stored key could not be unsealed just now (memo-storage-ui.js)
  ['Your entries are untouched. Memora could not unlock its stored key just now. Try again in a moment, or restart the computer if this keeps happening.','Tus entradas están intactas. Memora no pudo desbloquear su clave guardada ahora mismo. Inténtalo de nuevo en un momento o reinicia el ordenador si sigue pasando.','Vos entrées sont intactes. Memora n’a pas pu déverrouiller sa clé enregistrée pour le moment. Réessayez dans un instant, ou redémarrez l’ordinateur si cela continue.','Deine Einträge sind unverändert. Memora konnte seinen gespeicherten Schlüssel gerade nicht entsperren. Versuche es gleich noch einmal oder starte den Computer neu, wenn es weiter passiert.','你的条目完好无损。Memora 暂时无法解锁已保存的密钥。请稍后重试；如果持续出现，请重启电脑。'],


  ['Edited copy added. Review and save the entry.','Copia editada añadida. Revisa y guarda la entrada.','Copie modifiée ajoutée. Vérifiez et enregistrez l’entrée.','Bearbeitete Kopie hinzugefügt. Eintrag prüfen und speichern.','已添加编辑后的副本。请检查并保存条目。'],

  ['Main navigation','Navegación principal','Navigation principale','Hauptnavigation','主导航'],

  ['Memo','Notas','Notes','Notizen','备忘'],

  ['Finance','Finanzas','Finances','Finanzen','财务'],

  ['Planner','Planificador','Agenda','Planer','计划'],

  ['View','Vista','Affichage','Ansicht','视图'],

  ['Tools','Herramientas','Outils','Werkzeuge','工具'],

  ['Data','Datos','Données','Daten','数据'],

  ['Preferences','Preferencias','Préférences','Einstellungen','偏好设置'],

  ['Theme','Tema','Thème','Design','主题'],

  ['Privacy','Privacidad','Confidentialité','Datenschutz','隐私'],

  ['Image & media tools','Herramientas de imagen y medios','Outils image et médias','Bild- und Medienwerkzeuge','图像与媒体工具'],

  ['Open image and media tools','Abrir herramientas de imagen y medios','Ouvrir les outils image et médias','Bild- und Medienwerkzeuge öffnen','打开图像与媒体工具'],

  ['Export to PDF','Exportar a PDF','Exporter en PDF','Als PDF exportieren','导出为 PDF'],

  ['Sync & backup','Sincronización y copias','Synchronisation et sauvegarde','Synchronisierung und Sicherung','同步与备份'],

  ['Sync and backup','Sincronización y copias','Synchronisation et sauvegarde','Synchronisierung und Sicherung','同步与备份'],

  ['Sync & backup settings','Ajustes de sincronización y copias','Paramètres de synchronisation et sauvegarde','Sync- und Sicherungseinstellungen','同步与备份设置'],

  ['Pending changes','Cambios pendientes','Modifications en attente','Ausstehende Änderungen','待同步更改'],

  ['Last successful sync','Última sincronización correcta','Dernière synchronisation réussie','Letzte erfolgreiche Synchronisierung','上次成功同步'],

  ['Never','Nunca','Jamais','Nie','从未'],

  ['Local only','Solo local','Local uniquement','Nur lokal','仅本地'],

  ['Ready to sync','Listo para sincronizar','Prêt à synchroniser','Bereit zum Synchronisieren','准备同步'],

  ['Syncing…','Sincronizando…','Synchronisation…','Synchronisierung…','正在同步…'],

  ['Synced','Sincronizado','Synchronisé','Synchronisiert','已同步'],

  ['Changes waiting to sync','Cambios pendientes de sincronizar','Modifications à synchroniser','Änderungen warten auf Synchronisierung','有更改等待同步'],

  ['Server unavailable','Servidor no disponible','Serveur indisponible','Server nicht erreichbar','服务器不可用'],

  ['Sync password required','Se requiere contraseña de sincronización','Mot de passe de synchronisation requis','Sync-Passwort erforderlich','需要同步密码'],

  ['Could not save on this device. Keep the app open and retry.','No se pudo guardar en este dispositivo. Mantén la aplicación abierta y reintenta.','Impossible d’enregistrer sur cet appareil. Gardez l’application ouverte et réessayez.','Speichern auf diesem Gerät fehlgeschlagen. App geöffnet lassen und erneut versuchen.','无法保存到此设备。请保持应用打开并重试。'],

  ['Saving on this device…','Guardando en este dispositivo…','Enregistrement sur cet appareil…','Speichern auf diesem Gerät…','正在保存到此设备…'],

  ['Saved on this device','Guardado en este dispositivo','Enregistré sur cet appareil','Auf diesem Gerät gespeichert','已保存到此设备'],

  ['On this device','En este dispositivo','Sur cet appareil','Auf diesem Gerät','在此设备上'],

  ['Check the sync password in Settings.','Comprueba la contraseña de sincronización en Ajustes.','Vérifiez le mot de passe de synchronisation dans les paramètres.','Sync-Passwort in den Einstellungen prüfen.','请在设置中检查同步密码。'],

  ['Your personal server may be away. Sync again when it is reachable.','Tu servidor personal puede estar fuera de alcance. Sincroniza cuando esté accesible.','Votre serveur personnel est peut-être hors de portée. Synchronisez lorsqu’il sera accessible.','Dein persönlicher Server ist möglicherweise außer Reichweite. Synchronisiere, sobald er erreichbar ist.','个人服务器可能暂时无法连接。可连接时再同步。'],

  ['Connect your personal server in Settings when you want to sync.','Conecta tu servidor personal en Ajustes cuando quieras sincronizar.','Connectez votre serveur personnel dans les paramètres pour synchroniser.','Verbinde deinen persönlichen Server in den Einstellungen, wenn du synchronisieren möchtest.','需要同步时，请在设置中连接个人服务器。'],

  ['Some changes could not be sent. Retry, or check Library health in Settings if they remain pending.','No se pudieron enviar algunos cambios. Reintenta o revisa la salud de la biblioteca en Ajustes si siguen pendientes.','Certaines modifications n’ont pas pu être envoyées. Réessayez ou vérifiez l’état de la bibliothèque dans les paramètres.','Einige Änderungen konnten nicht gesendet werden. Erneut versuchen oder den Bibliothekszustand in den Einstellungen prüfen.','部分更改未能发送。请重试；若仍未同步，请在设置中检查图库健康度。'],

  ['Sync covers Memo, Finance, and Planner. Backups are managed in Settings.','La sincronización incluye Notas, Finanzas y Planificador. Las copias se gestionan en Ajustes.','La synchronisation inclut Notes, Finances et Agenda. Gérez les sauvegardes dans les paramètres.','Notizen, Finanzen und Planer werden synchronisiert. Sicherungen werden in den Einstellungen verwaltet.','同步包含备忘、财务与计划。备份在设置中管理。'],

  ['Retry saving','Reintentar guardar','Réessayer l’enregistrement','Speichern wiederholen','重试保存'],

  ['Sync now','Sincronizar ahora','Synchroniser maintenant','Jetzt synchronisieren','立即同步'],

  ['Image Editor','Editor de imágenes','Éditeur d’images','Bildeditor','图像编辑器'],

  ['Edit image','Editar imagen','Modifier l’image','Bild bearbeiten','编辑图像'],

  ['Choose image to edit','Elegir imagen para editar','Choisir l’image à modifier','Bild zum Bearbeiten wählen','选择要编辑的图像'],

  ['Choose an image to edit','Elige una imagen para editar','Choisissez une image à modifier','Wähle ein Bild zum Bearbeiten','选择要编辑的图像'],

  ['Choose a page, then use Edit image in its actions menu.','Elige una página y usa Editar imagen en su menú de acciones.','Choisissez une page, puis Modifier l’image dans son menu d’actions.','Wähle eine Seite und dann Bild bearbeiten im Aktionsmenü.','选择一页，然后在操作菜单中选择“编辑图像”。'],

  ['Crop, rotate, adjust light and colour, tune curves, and save a copy.','Recorta, gira, ajusta la luz y el color, afina curvas y guarda una copia.','Recadrez, pivotez, réglez la lumière et la couleur, ajustez les courbes et enregistrez une copie.','Zuschneiden, drehen, Licht und Farbe anpassen, Kurven feinstellen und eine Kopie speichern.','裁剪、旋转、调整光线与色彩、微调曲线并保存副本。'],

  ['Undo','Deshacer','Annuler','Rückgängig','撤销'],

  ['Redo','Rehacer','Rétablir','Wiederholen','重做'],

  ['Close Image Editor','Cerrar editor de imágenes','Fermer l’éditeur d’images','Bildeditor schließen','关闭图像编辑器'],

  ['Make an image your own','Dale tu toque a una imagen','Personnalisez une image','Gestalte dein Bild','随心编辑图像'],

  ['Crop, rotate, or adjust a still image. Your original stays intact.','Recorta, gira o ajusta una imagen fija. El original se conserva.','Recadrez, pivotez ou ajustez une image fixe. L’original reste intact.','Ein Standbild zuschneiden, drehen oder anpassen. Das Original bleibt erhalten.','裁剪、旋转或调整静态图像。原图保持不变。'],

  ['From device','Desde el dispositivo','Depuis l’appareil','Vom Gerät','从设备选择'],

  ['From library','Desde la biblioteca','Depuis la bibliothèque','Aus der Bibliothek','从图库选择'],

  ['JPEG, PNG, or WebP · up to 32 MB / 24 megapixels','JPEG, PNG o WebP · hasta 32 MB / 24 megapíxeles','JPEG, PNG ou WebP · jusqu’à 32 Mo / 24 mégapixels','JPEG, PNG oder WebP · bis 32 MB / 24 Megapixel','JPEG、PNG 或 WebP · 最大 32 MB / 2400 万像素'],

  ['Edited image preview','Vista previa de la imagen editada','Aperçu de l’image modifiée','Vorschau des bearbeiteten Bildes','编辑后图像预览'],

  ['Crop selection. Arrow keys move; Shift and arrow keys resize.','Selección de recorte. Flechas para mover; Mayús y flechas para redimensionar.','Sélection de recadrage. Flèches pour déplacer ; Maj et flèches pour redimensionner.','Zuschnitt. Pfeiltasten zum Verschieben; Umschalt und Pfeiltasten für die Größe.','裁剪选区。方向键移动；Shift 加方向键调整大小。'],

  ['Image tools','Herramientas de imagen','Outils d’image','Bildwerkzeuge','图像工具'],

  ['Crop','Recortar','Recadrer','Zuschneiden','裁剪'],

  ['Adjust','Ajustar','Ajuster','Anpassen','调整'],

  ['Rotate left','Girar a la izquierda','Pivoter à gauche','Nach links drehen','向左旋转'],

  ['Rotate right','Girar a la derecha','Pivoter à droite','Nach rechts drehen','向右旋转'],

  ['↶ Rotate','↶ Girar','↶ Pivoter','↶ Drehen','↶ 旋转'],

  ['Rotate ↷','Girar ↷','Pivoter ↷','Drehen ↷','旋转 ↷'],

  ['Flip horizontal','Voltear horizontalmente','Retourner horizontalement','Horizontal spiegeln','水平翻转'],

  ['Flip vertical','Voltear verticalmente','Retourner verticalement','Vertikal spiegeln','垂直翻转'],

  ['Aspect ratio','Relación de aspecto','Format','Seitenverhältnis','宽高比'],

  ['Free','Libre','Libre','Frei','自由'],

  ['Square','Cuadrado','Carré','Quadrat','正方形'],

  ['Drag inside to move; drag a corner to resize. Drag outside for a new crop. Arrows move; Shift + arrows resize.','Arrastra dentro para mover y una esquina para redimensionar. Arrastra fuera para un nuevo recorte. Flechas: mover; Mayús + flechas: tamaño.','Glissez à l’intérieur pour déplacer, un coin pour redimensionner, à l’extérieur pour un nouveau recadrage. Flèches : déplacer ; Maj + flèches : taille.','Innen ziehen zum Verschieben, an einer Ecke für die Größe, außerhalb für einen neuen Zuschnitt. Pfeile: verschieben; Umschalt + Pfeile: Größe.','拖动选区内部可移动，拖动角点可调整大小，在选区外拖动可重新框选。方向键移动；Shift 加方向键调整大小。'],

  ['Brightness','Brillo','Luminosité','Helligkeit','亮度'],

  ['Contrast','Contraste','Contraste','Kontrast','对比度'],

  ['Saturation','Saturación','Saturation','Sättigung','饱和度'],

  ['Original','Original','Original','Original','原图'],

  ['Save to device','Guardar en el dispositivo','Enregistrer sur l’appareil','Auf Gerät speichern','保存到设备'],

  ['Save copy','Guardar copia','Enregistrer une copie','Kopie speichern','保存副本'],

  ['Add copy to entry','Añadir copia a la entrada','Ajouter la copie à l’entrée','Kopie zum Eintrag hinzufügen','将副本添加到条目'],

  ['Unfinished image edit','Edición de imagen sin terminar','Modification d’image inachevée','Unfertige Bildbearbeitung','未完成的图像编辑'],

  ['Resume your saved edit, or discard it to start another.','Reanuda la edición guardada o descártala para empezar otra.','Reprenez la modification enregistrée ou abandonnez-la pour en commencer une autre.','Gespeicherte Bearbeitung fortsetzen oder verwerfen, um neu zu beginnen.','继续已保存的编辑，或放弃后开始新的编辑。'],

  ['Resume editing','Reanudar edición','Reprendre la modification','Bearbeitung fortsetzen','继续编辑'],

  ['Discard edit','Descartar edición','Abandonner la modification','Bearbeitung verwerfen','放弃编辑'],

  ['Keep your unfinished edit?','¿Conservar la edición sin terminar?','Conserver votre modification inachevée ?','Unfertige Bearbeitung behalten?','保留未完成的编辑？'],

  ['Your original is unchanged. You can keep this edit on this device and finish it later.','El original no cambia. Puedes conservar esta edición en el dispositivo y terminarla después.','L’original est inchangé. Vous pouvez conserver cette modification sur cet appareil et la terminer plus tard.','Das Original bleibt unverändert. Du kannst diese Bearbeitung auf dem Gerät behalten und später abschließen.','原图未改变。可在此设备上保留编辑，稍后继续。'],

  ['Keep draft & close','Guardar borrador y cerrar','Garder le brouillon et fermer','Entwurf behalten und schließen','保留草稿并关闭'],

  ['Keep editing','Seguir editando','Continuer la modification','Weiter bearbeiten','继续编辑'],

  ['Saving edit on this device…','Guardando edición en este dispositivo…','Enregistrement de la modification sur cet appareil…','Bearbeitung auf diesem Gerät speichern…','正在保存编辑到此设备…'],

  ['Edit saved on this device','Edición guardada en este dispositivo','Modification enregistrée sur cet appareil','Bearbeitung auf diesem Gerät gespeichert','编辑已保存到此设备'],

  ['Could not save this edit. Keep it open and retry.','No se pudo guardar esta edición. Mantenla abierta y reintenta.','Impossible d’enregistrer cette modification. Gardez-la ouverte et réessayez.','Bearbeitung konnte nicht gespeichert werden. Geöffnet lassen und erneut versuchen.','无法保存编辑。请保持编辑器打开并重试。'],

  ['Saved edit restored','Edición guardada restaurada','Modification enregistrée restaurée','Gespeicherte Bearbeitung wiederhergestellt','已恢复保存的编辑'],

  ['Unfinished edit saved on this device','Edición sin terminar guardada en este dispositivo','Modification inachevée enregistrée sur cet appareil','Unfertige Bearbeitung auf diesem Gerät gespeichert','此设备上有已保存的未完成编辑'],

  ['Unfinished image edit available in Image & media tools.','Hay una edición sin terminar en Herramientas de imagen y medios.','Une modification inachevée est disponible dans Outils image et médias.','Unfertige Bildbearbeitung unter Bild- und Medienwerkzeuge verfügbar.','可在“图像与媒体工具”中继续未完成的图像编辑。'],

  ['Copy: {width} × {height}{limit} · Original kept','Copia: {width} × {height}{limit} · Original conservado','Copie : {width} × {height}{limit} · Original conservé','Kopie: {width} × {height}{limit} · Original erhalten','副本：{width} × {height}{limit} · 保留原图'],

  [' · reduced to fit the export limit',' · reducida al límite de exportación',' · réduite pour respecter la limite d’exportation',' · auf die Exportgrenze verkleinert',' · 已缩小至导出限制'],

  ['Opening image…','Abriendo imagen…','Ouverture de l’image…','Bild wird geöffnet…','正在打开图像…'],

  ['Preparing copy…','Preparando copia…','Préparation de la copie…','Kopie wird vorbereitet…','正在准备副本…'],

  ['Copy saved to device. Original kept.','Copia guardada en el dispositivo. Original conservado.','Copie enregistrée sur l’appareil. Original conservé.','Kopie auf Gerät gespeichert. Original erhalten.','副本已保存到设备。保留原图。'],

  ['Return to the original section to edit this image.','Vuelve a la sección original para editar esta imagen.','Revenez à la section d’origine pour modifier cette image.','Zum Bearbeiten dieses Bildes zum ursprünglichen Bereich zurückkehren.','请返回原来的版块编辑此图像。'],

  ['This image is no longer available.','Esta imagen ya no está disponible.','Cette image n’est plus disponible.','Dieses Bild ist nicht mehr verfügbar.','此图像已不可用。'],

  ['The source image changed. Reopen it from the entry.','La imagen de origen cambió. Ábrela de nuevo desde la entrada.','L’image source a changé. Rouvrez-la depuis l’entrée.','Das Quellbild wurde geändert. Erneut aus dem Eintrag öffnen.','源图像已改变。请从条目重新打开。'],

  ['Image adjustments are unavailable in this browser.','Los ajustes de imagen no están disponibles en este navegador.','Les réglages d’image sont indisponibles dans ce navigateur.','Bildanpassungen sind in diesem Browser nicht verfügbar.','此浏览器不支持图像调整。'],

  ['Undo a step before adding more edits.','Deshaz un paso antes de añadir más cambios.','Annulez une étape avant d’ajouter des modifications.','Vor weiteren Änderungen einen Schritt rückgängig machen.','请先撤销一步再添加更多编辑。'],

  ['Choose a still PNG; animated PNG is not supported.','Elige un PNG fijo; no se admite PNG animado.','Choisissez un PNG fixe ; les PNG animés ne sont pas pris en charge.','Ein unbewegtes PNG wählen; animierte PNGs werden nicht unterstützt.','请选择静态 PNG；不支持动态 PNG。'],

  ['Choose a still image; animated WebP is not supported.','Elige una imagen fija; no se admite WebP animado.','Choisissez une image fixe ; les WebP animés ne sont pas pris en charge.','Ein Standbild wählen; animierte WebP werden nicht unterstützt.','请选择静态图像；不支持动态 WebP。'],

  ['Choose a valid JPEG, PNG, or WebP still image. Use GIF Editor for animations.','Elige una imagen fija JPEG, PNG o WebP válida. Usa el editor GIF para animaciones.','Choisissez une image fixe JPEG, PNG ou WebP valide. Utilisez l’éditeur GIF pour les animations.','Ein gültiges JPEG-, PNG- oder WebP-Standbild wählen. Für Animationen den GIF-Editor verwenden.','请选择有效的 JPEG、PNG 或 WebP 静态图像。动画请使用 GIF 编辑器。'],

  ['Choose an image up to 24 megapixels and 16,384 pixels per side.','Elige una imagen de hasta 24 megapíxeles y 16.384 píxeles por lado.','Choisissez une image de 24 mégapixels maximum et 16 384 pixels par côté.','Ein Bild mit höchstens 24 Megapixeln und 16.384 Pixeln pro Seite wählen.','请选择不超过 2400 万像素且每边不超过 16,384 像素的图像。'],

  ['The original image could not be loaded.','No se pudo cargar la imagen original.','Impossible de charger l’image originale.','Das Originalbild konnte nicht geladen werden.','无法加载原图。'],

  ['Choose an image smaller than 32 MB.','Elige una imagen de menos de 32 MB.','Choisissez une image de moins de 32 Mo.','Ein Bild unter 32 MB wählen.','请选择小于 32 MB 的图像。'],

  ['Image loading cancelled.','Carga de imagen cancelada.','Chargement de l’image annulé.','Laden des Bildes abgebrochen.','已取消加载图像。'],

  ['This image could not be decoded.','No se pudo decodificar esta imagen.','Impossible de décoder cette image.','Dieses Bild konnte nicht dekodiert werden.','无法解码此图像。'],

  ['Image decoding took too long. Try a smaller image.','La decodificación tardó demasiado. Prueba con una imagen más pequeña.','Le décodage a pris trop de temps. Essayez une image plus petite.','Die Bilddekodierung dauerte zu lange. Ein kleineres Bild versuchen.','图像解码超时。请尝试较小的图像。'],

  ['Please wait for the current save to finish.','Espera a que termine el guardado actual.','Attendez la fin de l’enregistrement en cours.','Bitte warten, bis das Speichern abgeschlossen ist.','请等待当前保存完成。'],

  ['Could not update the saved edit. Keep editing, or retry.','No se pudo actualizar la edición guardada. Sigue editando o reintenta.','Impossible de mettre à jour la modification enregistrée. Continuez ou réessayez.','Gespeicherte Bearbeitung konnte nicht aktualisiert werden. Weiter bearbeiten oder erneut versuchen.','无法更新已保存的编辑。请继续编辑或重试。'],

  ['Image encoding failed.','Error al codificar la imagen.','Échec de l’encodage de l’image.','Bildkodierung fehlgeschlagen.','图像编码失败。'],

  ['Save this copy inside its protected entry.','Guarda esta copia en su entrada protegida.','Enregistrez cette copie dans son entrée protégée.','Diese Kopie im geschützten Eintrag speichern.','请将副本保存在其受保护的条目内。'],

  ['This saved edit could not be restored. Its data has been retained.','No se pudo restaurar esta edición. Sus datos se conservan.','Impossible de restaurer cette modification. Ses données ont été conservées.','Bearbeitung konnte nicht wiederhergestellt werden. Die Daten wurden behalten.','无法恢复此编辑。其数据已保留。'],

  ['The saved edit has been retained.','La edición guardada se conserva.','La modification enregistrée a été conservée.','Die gespeicherte Bearbeitung wurde behalten.','已保留保存的编辑。'],

  ['The saved image source is unavailable.','La imagen de origen guardada no está disponible.','L’image source enregistrée est indisponible.','Das gespeicherte Quellbild ist nicht verfügbar.','保存的源图像不可用。'],

  ['Discard the saved image edit? Your original will be kept.','¿Descartar la edición guardada? Se conservará el original.','Abandonner la modification enregistrée ? L’original sera conservé.','Gespeicherte Bildbearbeitung verwerfen? Das Original bleibt erhalten.','放弃已保存的图像编辑？原图将保留。'],

  ['Discard image edit','Descartar edición de imagen','Abandonner la modification d’image','Bildbearbeitung verwerfen','放弃图像编辑'],

  ['Keep draft','Conservar borrador','Garder le brouillon','Entwurf behalten','保留草稿'],

  ['Could not discard the saved edit. Please retry.','No se pudo descartar la edición guardada. Reintenta.','Impossible d’abandonner la modification enregistrée. Réessayez.','Gespeicherte Bearbeitung konnte nicht verworfen werden. Erneut versuchen.','无法放弃已保存的编辑。请重试。'],

  ['Save or close the current entry before opening Image Editor.','Guarda o cierra la entrada actual antes de abrir el editor de imágenes.','Enregistrez ou fermez l’entrée actuelle avant d’ouvrir l’éditeur d’images.','Aktuellen Eintrag speichern oder schließen, bevor der Bildeditor geöffnet wird.','请先保存或关闭当前条目，再打开图像编辑器。'],

  ['Image edit recovery is unavailable: {error}','La recuperación de edición no está disponible: {error}','Récupération de la modification indisponible : {error}','Wiederherstellung der Bildbearbeitung nicht verfügbar: {error}','图像编辑恢复不可用：{error}'],

  ['The Image Editor could not load. Please try again.','No se pudo cargar el editor de imágenes. Reintenta.','Impossible de charger l’éditeur d’images. Réessayez.','Der Bildeditor konnte nicht geladen werden. Erneut versuchen.','无法加载图像编辑器。请重试。']

]);

// Reliability and reminders.
MemoI18n.addMessages([
  ['Checking offline files…','Comprobando archivos sin conexión…','Vérification des fichiers hors ligne…','Offline-Dateien werden geprüft…','正在检查离线文件…'],
  ['Files available offline: {ready} of {total}','Archivos sin conexión: {ready} de {total}','Fichiers hors ligne : {ready} sur {total}','Offline verfügbar: {ready} von {total}','离线可用文件：{ready} / {total}'],
  ['All files available offline','Todos los archivos disponibles sin conexión','Tous les fichiers disponibles hors ligne','Alle Dateien offline verfügbar','所有文件均可离线使用'],
  ['Retry file downloads','Reintentar descargas','Réessayer les téléchargements','Dateidownloads wiederholen','重试文件下载'],
  ['File missing on server','Falta el archivo en el servidor','Fichier absent du serveur','Datei fehlt auf dem Server','服务器上找不到文件'],
  ['File download failed','Error al descargar el archivo','Échec du téléchargement','Dateidownload fehlgeschlagen','文件下载失败'],
  ['Could not store file on this device','No se pudo guardar el archivo en este dispositivo','Impossible de stocker le fichier sur cet appareil','Datei konnte nicht auf diesem Gerät gespeichert werden','无法将文件保存到此设备'],
  ['Local file needs attention','El archivo local necesita atención','Le fichier local nécessite votre attention','Lokale Datei erfordert Aufmerksamkeit','本地文件需要处理'],
  ['Change could not be sent. Retry sync.','No se pudo enviar el cambio. Reintenta la sincronización.','Modification non envoyée. Réessayez la synchronisation.','Änderung konnte nicht gesendet werden. Synchronisierung wiederholen.','无法发送更改。请重试同步。'],
  ['Planner reminders','Recordatorios','Rappels du planning','Planer-Erinnerungen','计划提醒'],
  ['An event is coming up. Open Planner.','Se acerca un evento. Abre el planificador.','Un événement approche. Ouvrez le planning.','Ein Termin steht bevor. Planer öffnen.','有即将开始的日程。请打开计划。'],
  ['Reminders require the Android app on this device.','Los recordatorios requieren la app de Android en este dispositivo.','Les rappels nécessitent l’application Android sur cet appareil.','Erinnerungen benötigen die Android-App auf diesem Gerät.','此设备需要 Android 应用才能接收提醒。'],
  ['Could not schedule reminders. Retry.','No se pudieron programar los recordatorios. Reintenta.','Impossible de programmer les rappels. Réessayez.','Erinnerungen konnten nicht geplant werden. Erneut versuchen.','无法安排提醒。请重试。'],
  ['Reminders enabled. Android may delay alerts to save battery. All-day reminders use 9 AM.','Recordatorios activados. Android puede retrasarlos para ahorrar batería. Los de todo el día usan las 9:00.','Rappels activés. Android peut les retarder pour économiser la batterie. Les journées entières utilisent 9 h.','Erinnerungen aktiv. Android kann sie zum Energiesparen verzögern. Ganztägige Termine verwenden 9 Uhr.','提醒已启用。Android 可能为省电而延迟提醒。全天日程使用上午 9 点。'],
  ['Notifications are disabled on this device. Enable them to receive reminders.','Las notificaciones están desactivadas. Actívalas para recibir recordatorios.','Les notifications sont désactivées. Activez-les pour recevoir des rappels.','Benachrichtigungen sind deaktiviert. Für Erinnerungen aktivieren.','此设备已关闭通知。请启用通知以接收提醒。'],
  ['Retry reminders','Reintentar recordatorios','Réessayer les rappels','Erinnerungen erneut versuchen','重试提醒'],
  ['Enable reminders','Activar recordatorios','Activer les rappels','Erinnerungen aktivieren','启用提醒'],
  ['Rendering copy…','Generando copia…','Création de la copie…','Kopie wird gerendert…','正在生成副本…'],
  ['Encoding image…','Codificando imagen…','Encodage de l’image…','Bild wird kodiert…','正在编码图像…'],
  ['Saving copy…','Guardando copia…','Enregistrement de la copie…','Kopie wird gespeichert…','正在保存副本…'],
  ['Download started. Your edit is kept for recovery.','Descarga iniciada. Tu edición se conserva para recuperarla.','Téléchargement lancé. Votre modification est conservée pour récupération.','Download gestartet. Deine Bearbeitung bleibt zur Wiederherstellung gespeichert.','下载已开始。编辑内容已保留，可供恢复。']
]);

MemoI18n.addMessages([
  ['Restore backup','Restaurar copia','Restaurer une sauvegarde','Sicherung wiederherstellen','恢复备份'],
  ['How would you like to restore this backup?','¿Cómo quieres restaurar esta copia?','Comment souhaitez-vous restaurer cette sauvegarde ?','Wie möchtest du diese Sicherung wiederherstellen?','您想如何恢复此备份？'],
  ['Replace','Reemplazar','Remplacer','Ersetzen','替换'],
  ['Merge','Combinar','Fusionner','Zusammenführen','合并'],
  ['Restore cancelled. Your data is unchanged.','Restauración cancelada. Tus datos siguen intactos.','Restauration annulée. Vos données sont inchangées.','Wiederherstellung abgebrochen. Deine Daten bleiben unverändert.','已取消恢复。您的数据未更改。'],
  ['Choose all ZIP parts and the manifest to restore a backup.','Selecciona todas las partes ZIP y el manifiesto para restaurar una copia.','Sélectionnez toutes les parties ZIP et le manifeste pour restaurer une sauvegarde.','Wähle alle ZIP-Teile und das Manifest für die Wiederherstellung.','请选择所有 ZIP 分卷和清单以恢复备份。'],
  ['Verifying selected backup set…','Verificando la copia seleccionada…','Vérification de la sauvegarde sélectionnée…','Ausgewählte Sicherung wird geprüft…','正在验证所选备份集…'],
  ['Reading part {part}/{total}…','Leyendo parte {part}/{total}…','Lecture de la partie {part}/{total}…','Teil {part}/{total} wird gelesen…','正在读取第 {part}/{total} 卷…'],
  ['Import complete. Data restored.','Importación completada. Datos restaurados.','Importation terminée. Données restaurées.','Import abgeschlossen. Daten wiederhergestellt.','导入完成。数据已恢复。'],
  ['Import complete. {memos} memos, {finance} finance, {planner} planner restored.','Importación completada. Restaurados: {memos} notas, {finance} finanzas, {planner} planificación.','Importation terminée. Restauration : {memos} notes, {finance} finances, {planner} planning.','Import abgeschlossen. Wiederhergestellt: {memos} Notizen, {finance} Finanzen, {planner} Planer.','导入完成。已恢复 {memos} 条备忘、{finance} 条财务、{planner} 条计划。'],
  ['Import failed: {error}','Error de importación: {error}','Échec de l’importation : {error}','Import fehlgeschlagen: {error}','导入失败：{error}'],
]);

// Folder shelf toggle on the Memo home.
MemoI18n.addMessages([
  ['Show all folders as a grid','Mostrar todas las carpetas en cuadrícula','Afficher tous les dossiers en grille','Alle Ordner als Raster anzeigen','以网格显示全部文件夹'],
  ['Show folders in a row','Mostrar carpetas en una fila','Afficher les dossiers sur une ligne','Ordner in einer Reihe anzeigen','以单行显示文件夹'],
]);

// Sync: changes the server rejected because their entry no longer exists.
MemoI18n.addMessages([
  ['{n} change(s) were not saved: the entry no longer exists on your server.','{n} cambio(s) no se guardaron: la entrada ya no existe en tu servidor.','{n} modification(s) non enregistrée(s) : l’entrée n’existe plus sur votre serveur.','{n} Änderung(en) nicht gespeichert: Der Eintrag existiert auf deinem Server nicht mehr.','{n} 项更改未保存：该条目在你的服务器上已不存在。'],
  ['Not saved: this entry no longer exists on your server.','No guardado: esta entrada ya no existe en tu servidor.','Non enregistré : cette entrée n’existe plus sur votre serveur.','Nicht gespeichert: Dieser Eintrag existiert auf deinem Server nicht mehr.','未保存：该条目在你的服务器上已不存在。'],
]);

// Image tools (ported from ImageDB): the Tools sheet, All tools and the tools.
MemoI18n.addMessages([
  ['All tools','Todas las herramientas','Tous les outils','Alle Werkzeuge','全部工具'],
  ['Open all tools','Abrir todas las herramientas','Ouvrir tous les outils','Alle Werkzeuge öffnen','打开全部工具'],
  ['Unfinished image edit available in All tools.','Hay una edición sin terminar en Todas las herramientas.','Une modification inachevée est disponible dans Tous les outils.','Eine unfertige Bildbearbeitung ist unter Alle Werkzeuge verfügbar.','“全部工具”中有未完成的图片编辑。'],
  ['Create','Crear','Créer','Erstellen','创建'],
  ['Edit','Editar','Modifier','Bearbeiten','编辑'],
  ['Text','Texto','Texte','Text','文字'],
  ['Share safely','Compartir con seguridad','Partager en sécurité','Sicher teilen','安全分享'],
  ['Find','Buscar','Trouver','Finden','查找'],
  ['Suggested for this image','Sugeridas para esta imagen','Suggérés pour cette image','Für dieses Bild vorgeschlagen','为此图片推荐'],
  ['No tools are available for this image.','No hay herramientas disponibles para esta imagen.','Aucun outil n’est disponible pour cette image.','Für dieses Bild sind keine Werkzeuge verfügbar.','此图片没有可用的工具。'],
  ['This entry has no images.','Esta entrada no tiene imágenes.','Cette entrée n’a pas d’images.','Dieser Eintrag hat keine Bilder.','此条目没有图片。'],
  ['Image {n}','Imagen {n}','Image {n}','Bild {n}','图片 {n}'],
  ['Scan documents','Escanear documentos','Numériser des documents','Dokumente scannen','扫描文档'],
  ['Scan paper with the camera: edges found and straightened, saved as a new entry.','Escanea papel con la cámara: se detectan y enderezan los bordes y se guarda como nueva entrada.','Numérisez du papier avec l’appareil photo : bords détectés et redressés, enregistré comme nouvelle entrée.','Papier mit der Kamera scannen: Ränder erkannt und begradigt, als neuer Eintrag gespeichert.','用相机扫描纸张：自动识别并拉直边缘，保存为新条目。'],
  ['Scan {date}','Escaneo {date}','Numérisation {date}','Scan {date}','扫描 {date}'],
  ['QR code & barcode','Código QR y de barras','QR code et code-barres','QR-Code & Barcode','二维码和条形码'],
  ['Looking for codes…','Buscando códigos…','Recherche de codes…','Suche nach Codes…','正在查找代码…'],
  ['No QR code or barcode was found in this image.','No se encontró ningún código QR ni de barras en esta imagen.','Aucun QR code ni code-barres trouvé dans cette image.','In diesem Bild wurde kein QR-Code oder Barcode gefunden.','此图片中未找到二维码或条形码。'],
  ['Translate','Traducir','Traduire','Übersetzen','翻译'],
  ['Reading the text…','Leyendo el texto…','Lecture du texte…','Text wird gelesen…','正在读取文字…'],
  ['Detecting the language…','Detectando el idioma…','Détection de la langue…','Sprache wird erkannt…','正在检测语言…'],
  ['From','De','De','Von','从'],
  ['To','A','Vers','Nach','到'],
  ['Translating…','Traduciendo…','Traduction…','Wird übersetzt…','正在翻译…'],
  ['Translated on this device.','Traducido en este dispositivo.','Traduit sur cet appareil.','Auf diesem Gerät übersetzt.','已在此设备上翻译。'],
  ['Copy translation','Copiar traducción','Copier la traduction','Übersetzung kopieren','复制译文'],
  ['Copy original','Copiar original','Copier l’original','Original kopieren','复制原文'],
  ['Original text','Texto original','Texte original','Originaltext','原文'],
  ['Remove background','Quitar fondo','Supprimer l’arrière-plan','Hintergrund entfernen','移除背景'],
  ['Finding the subject…','Buscando el motivo…','Recherche du sujet…','Motiv wird gesucht…','正在查找主体…'],
  ['No clear subject was found in this image.','No se encontró un motivo claro en esta imagen.','Aucun sujet net n’a été trouvé dans cette image.','In diesem Bild wurde kein klares Motiv gefunden.','此图片中未找到清晰的主体。'],
  ['Privacy blur','Desenfoque de privacidad','Flou de confidentialité','Datenschutz-Unschärfe','隐私模糊'],
  ['Finding faces and text…','Buscando caras y texto…','Recherche de visages et de texte…','Gesichter und Text werden gesucht…','正在查找人脸和文字…'],
  ['Hold a finger still on the image to see exactly what will be hidden.','Mantén el dedo quieto sobre la imagen para ver exactamente qué se ocultará.','Gardez le doigt immobile sur l’image pour voir exactement ce qui sera masqué.','Halte einen Finger still auf das Bild, um genau zu sehen, was verborgen wird.','手指在图片上按住不动，即可查看将被隐藏的部分。'],
  ['Paint','Pintar','Peindre','Malen','涂抹'],
  ['Erase','Borrar','Effacer','Radieren','擦除'],
  ['Mosaic','Mosaico','Mosaïque','Mosaik','马赛克'],
  ['Blur','Desenfocar','Flou','Unschärfe','模糊'],
  ['Show mask','Mostrar máscara','Afficher le masque','Maske zeigen','显示遮罩'],
  ['Scan document','Escanear documento','Numériser le document','Dokument scannen','扫描文档'],
  ['Drag the corners to the edges of the page.','Arrastra las esquinas hasta los bordes de la página.','Faites glisser les coins vers les bords de la page.','Ziehe die Ecken an die Ränder der Seite.','将四个角拖到页面边缘。'],
  ['Straighten','Enderezar','Redresser','Begradigen','拉直'],
  ['Adjust corners','Ajustar esquinas','Ajuster les coins','Ecken anpassen','调整四角'],
  ['Clean','Limpio','Net','Sauber','清晰'],
  ['Black & white','Blanco y negro','Noir et blanc','Schwarzweiß','黑白'],
  ['Add to this entry','Añadir a esta entrada','Ajouter à cette entrée','Zu diesem Eintrag hinzufügen','添加到此条目'],
  ['Added to the entry. Review it and tap Post.','Añadido a la entrada. Revísala y toca Publicar.','Ajouté à l’entrée. Vérifiez-la et touchez Publier.','Zum Eintrag hinzugefügt. Prüfe ihn und tippe auf Posten.','已添加到条目。请检查后点按“发布”。'],
  ['New entry started. Review it and tap Post.','Nueva entrada iniciada. Revísala y toca Publicar.','Nouvelle entrée commencée. Vérifiez-la et touchez Publier.','Neuer Eintrag begonnen. Prüfe ihn und tippe auf Posten.','已开始新条目。请检查后点按“发布”。'],
  ['Share','Compartir','Partager','Teilen','分享'],
  ['Copy','Copiar','Copier','Kopieren','复制'],
  ['Open','Abrir','Ouvrir','Öffnen','打开'],
  ['Copied to clipboard','Copiado al portapapeles','Copié dans le presse-papiers','In die Zwischenablage kopiert','已复制到剪贴板'],
  ['This tool works on images stored in the Android app.','Esta herramienta funciona con imágenes guardadas en la app de Android.','Cet outil fonctionne avec les images enregistrées dans l’app Android.','Dieses Werkzeug funktioniert mit Bildern, die in der Android-App gespeichert sind.','此工具适用于保存在 Android 应用中的图片。'],
  ['The on-device model is not ready yet. Connect to the internet once and try again.','El modelo del dispositivo aún no está listo. Conéctate a internet una vez y vuelve a intentarlo.','Le modèle sur l’appareil n’est pas encore prêt. Connectez-vous à Internet une fois et réessayez.','Das Modell auf dem Gerät ist noch nicht bereit. Verbinde dich einmal mit dem Internet und versuche es erneut.','设备上的模型尚未就绪。请联网一次后重试。'],
  ['That tool could not run on this image.','Esa herramienta no pudo ejecutarse con esta imagen.','Cet outil n’a pas pu s’exécuter sur cette image.','Dieses Werkzeug konnte auf diesem Bild nicht ausgeführt werden.','该工具无法在此图片上运行。'],
]);

// Image information sheet (memo-tools-info.js).
MemoI18n.addMessages([
  ['Image information','Información de la imagen','Informations sur l’image','Bildinformationen','图片信息'],
  ['Reading the file…','Leyendo el archivo…','Lecture du fichier…','Datei wird gelesen…','正在读取文件…'],
  ['Type','Tipo','Type','Typ','类型'],
  ['File size','Tamaño del archivo','Taille du fichier','Dateigröße','文件大小'],
  ['Dimensions','Dimensiones','Dimensions','Abmessungen','尺寸'],
  ['Added to Memora','Añadida a Memora','Ajoutée à Memora','Zu Memora hinzugefügt','添加到 Memora'],
  ['Taken','Tomada','Prise','Aufgenommen','拍摄时间'],
  ['Camera','Cámara','Appareil photo','Kamera','相机'],
  ['Software','Software','Logiciel','Software','软件'],
  ['Description in the file','Descripción en el archivo','Description dans le fichier','Beschreibung in der Datei','文件中的描述'],
  ['Location in the file','Ubicación en el archivo','Position dans le fichier','Standort in der Datei','文件中的位置'],
  ['Yes — removed only if you strip it','Sí: solo se elimina si la quitas','Oui — supprimée seulement si vous la retirez','Ja – wird nur entfernt, wenn du ihn löschst','是——只有你清除时才会删除'],
  ['Stored as','Guardada como','Enregistrée sous','Gespeichert als','保存为'],
  ['Edit metadata','Editar metadatos','Modifier les métadonnées','Metadaten bearbeiten','编辑元数据'],
  ['Remove location…','Quitar ubicación…','Supprimer la position…','Standort entfernen…','移除位置…'],
]);

// Organize & smart library (memo-insights, -duplicates, -cleanup, -saved-searches).
MemoI18n.addMessages([
  ['Organize','Organizar','Organiser','Organisieren','整理'],
  ['Auto-organize','Organización automática','Organisation automatique','Automatisch ordnen','自动整理'],
  ['Recognize what is in each photo, on this phone, for search, smart albums and tag suggestions.','Reconoce lo que hay en cada foto, en este teléfono, para buscar, álbumes inteligentes y sugerencias de etiquetas.','Reconnaît le contenu de chaque photo, sur ce téléphone, pour la recherche, les albums intelligents et les suggestions de tags.','Erkennt, was auf jedem Foto ist – auf diesem Telefon – für Suche, smarte Alben und Tag-Vorschläge.','在此手机上识别每张照片的内容，用于搜索、智能相册和标签建议。'],
  ['Duplicates','Duplicados','Doublons','Duplikate','重复项'],
  ['Find entries with the same or nearly the same image and decide what to keep.','Encuentra entradas con la misma imagen o casi la misma y decide qué conservar.','Trouvez les entrées avec la même image ou presque et choisissez quoi garder.','Finde Einträge mit demselben oder fast demselben Bild und entscheide, was bleibt.','查找图片相同或几乎相同的条目，并决定保留哪些。'],
  ['Clean up similar photos','Limpiar fotos parecidas','Nettoyer les photos similaires','Ähnliche Fotos aufräumen','清理相似照片'],
  ['Group bursts and retakes, keep the best one, and move the rest to the Bin.','Agrupa ráfagas y repeticiones, conserva la mejor y mueve el resto a la Papelera.','Regroupe rafales et reprises, garde la meilleure et place le reste dans la corbeille.','Gruppiert Serien und Wiederholungen, behält die beste und verschiebt den Rest in den Papierkorb.','将连拍和重拍分组，保留最好的一张，其余移入回收站。'],
  ['Saved searches','Búsquedas guardadas','Recherches enregistrées','Gespeicherte Suchen','已保存的搜索'],
  ['Save what you are looking at as a smart folder that updates by itself.','Guarda lo que estás viendo como una carpeta inteligente que se actualiza sola.','Enregistrez ce que vous regardez comme un dossier intelligent qui se met à jour tout seul.','Speichere die aktuelle Ansicht als smarten Ordner, der sich selbst aktualisiert.','将当前视图保存为会自动更新的智能文件夹。'],
  ['Memora recognizes what is in each photo, on this phone, so you can search for it and get smart albums and tag suggestions. Nothing is uploaded, and nothing changes unless you tap a suggestion.','Memora reconoce lo que hay en cada foto, en este teléfono, para que puedas buscarlo y obtener álbumes inteligentes y sugerencias de etiquetas. No se sube nada y nada cambia a menos que toques una sugerencia.','Memora reconnaît le contenu de chaque photo, sur ce téléphone, pour que vous puissiez le rechercher et obtenir des albums intelligents et des suggestions de tags. Rien n’est envoyé et rien ne change sans votre accord.','Memora erkennt auf diesem Telefon, was auf jedem Foto ist, damit du danach suchen kannst und smarte Alben und Tag-Vorschläge bekommst. Nichts wird hochgeladen und nichts ändert sich, solange du keinen Vorschlag antippst.','Memora 在此手机上识别每张照片的内容，方便你搜索，并提供智能相册和标签建议。不会上传任何内容，除非你点按建议，否则不会更改任何内容。'],
  ['Analyze images on this phone','Analizar imágenes en este teléfono','Analyser les images sur ce téléphone','Bilder auf diesem Telefon analysieren','在此手机上分析图片'],
  ['Smart albums','Álbumes inteligentes','Albums intelligents','Smarte Alben','智能相册'],
  ['Clear results','Borrar resultados','Effacer les résultats','Ergebnisse löschen','清除结果'],
  ['Show all','Mostrar todo','Tout afficher','Alle anzeigen','显示全部'],
  ['Smart album: {name}','Álbum inteligente: {name}','Album intelligent : {name}','Smartes Album: {name}','智能相册：{name}'],
  ['Saved search: {name}','Búsqueda guardada: {name}','Recherche enregistrée : {name}','Gespeicherte Suche: {name}','已保存的搜索：{name}'],
  ['Entries with images similar to the one you picked, most similar first.','Entradas con imágenes parecidas a la elegida, las más parecidas primero.','Entrées avec des images proches de celle choisie, les plus proches d’abord.','Einträge mit Bildern ähnlich dem gewählten, die ähnlichsten zuerst.','与所选图片相似的条目，最相似的排在前面。'],
  ['Find similar','Buscar parecidas','Trouver des similaires','Ähnliche finden','查找相似'],
  ['No similar images found.','No se encontraron imágenes parecidas.','Aucune image similaire trouvée.','Keine ähnlichen Bilder gefunden.','未找到相似图片。'],
  ['This image has not been analyzed yet. Auto-organize will get to it shortly.','Esta imagen aún no se ha analizado. La organización automática lo hará pronto.','Cette image n’a pas encore été analysée. L’organisation automatique s’en chargera bientôt.','Dieses Bild wurde noch nicht analysiert. Das automatische Ordnen kommt gleich dazu.','此图片尚未分析，自动整理很快就会处理。'],
  ['Find similar works in the Android app.','Buscar parecidas funciona en la app de Android.','Trouver des similaires fonctionne dans l’app Android.','Ähnliche finden funktioniert in der Android-App.','“查找相似”适用于 Android 应用。'],
  ['Suggested','Sugeridas','Suggérés','Vorgeschlagen','建议'],
  ['Add tag {tag}','Añadir etiqueta {tag}','Ajouter le tag {tag}','Tag {tag} hinzufügen','添加标签 {tag}'],
  ['QR code','Código QR','QR code','QR-Code','二维码'],
  ['{n} uncategorized entries look like {name}.','{n} entradas sin carpeta parecen {name}.','{n} entrées sans dossier ressemblent à {name}.','{n} Einträge ohne Ordner sehen nach {name} aus.','{n} 个未分类条目看起来像“{name}”。'],
  ['Make a “{name}” folder','Crear la carpeta «{name}»','Créer le dossier « {name} »','Ordner „{name}“ anlegen','创建“{name}”文件夹'],
  ['{n} entries show “{tag}” but are not tagged with it.','{n} entradas muestran «{tag}» pero no tienen esa etiqueta.','{n} entrées montrent « {tag} » mais n’ont pas ce tag.','{n} Einträge zeigen „{tag}“, sind aber nicht damit getaggt.','{n} 个条目显示“{tag}”，但没有该标签。'],
  ['Tag them “{tag}”','Etiquetarlas «{tag}»','Leur ajouter « {tag} »','Mit „{tag}“ taggen','为它们添加“{tag}”'],
  ['Add the tag “{tag}” to {n} entries?','¿Añadir la etiqueta «{tag}» a {n} entradas?','Ajouter le tag « {tag} » à {n} entrées ?','Den Tag „{tag}“ zu {n} Einträgen hinzufügen?','为 {n} 个条目添加标签“{tag}”？'],
  ['Move {n} uncategorized entries into a “{name}” folder?','¿Mover {n} entradas sin carpeta a la carpeta «{name}»?','Déplacer {n} entrées sans dossier dans le dossier « {name} » ?','{n} Einträge ohne Ordner in den Ordner „{name}“ verschieben?','将 {n} 个未分类条目移入“{name}”文件夹？'],
  ['Apply','Aplicar','Appliquer','Anwenden','应用'],
  ['Done','Hecho','Terminé','Erledigt','完成'],
  ['Not now','Ahora no','Pas maintenant','Nicht jetzt','以后再说'],
  ['Auto-organize is off. Nothing is analyzed.','La organización automática está desactivada. No se analiza nada.','L’organisation automatique est désactivée. Rien n’est analysé.','Automatisches Ordnen ist aus. Nichts wird analysiert.','自动整理已关闭，不会分析任何内容。'],
  ['Auto-organize works in the Android app. It analyzes images on the phone, never on a server.','La organización automática funciona en la app de Android. Analiza las imágenes en el teléfono, nunca en un servidor.','L’organisation automatique fonctionne dans l’app Android. Elle analyse les images sur le téléphone, jamais sur un serveur.','Automatisches Ordnen funktioniert in der Android-App. Es analysiert Bilder auf dem Telefon, nie auf einem Server.','自动整理适用于 Android 应用，在手机上分析图片，绝不在服务器上。'],
  ['Auto-organize needs Google Play services, which is unavailable on this device.','La organización automática necesita los servicios de Google Play, que no están disponibles en este dispositivo.','L’organisation automatique nécessite les services Google Play, indisponibles sur cet appareil.','Automatisches Ordnen braucht Google Play-Dienste, die auf diesem Gerät nicht verfügbar sind.','自动整理需要 Google Play 服务，此设备不可用。'],
  ['Preparing the on-device models with Google Play services…','Preparando los modelos del dispositivo con los servicios de Google Play…','Préparation des modèles sur l’appareil avec les services Google Play…','Modelle auf dem Gerät werden mit Google Play-Diensten vorbereitet…','正在通过 Google Play 服务准备设备上的模型…'],
  ['Waiting for the on-device models to download. Memora will retry when the phone is online.','Esperando a que se descarguen los modelos. Memora lo reintentará cuando el teléfono tenga conexión.','En attente du téléchargement des modèles. Memora réessaiera quand le téléphone sera en ligne.','Warte auf den Download der Modelle. Memora versucht es erneut, sobald das Telefon online ist.','正在等待模型下载，手机联网后 Memora 会重试。'],
  ['Add images and they will be organized automatically.','Añade imágenes y se organizarán automáticamente.','Ajoutez des images, elles seront organisées automatiquement.','Füge Bilder hinzu, sie werden automatisch geordnet.','添加图片后会自动整理。'],
  ['Analyzing… {done} of {total} images','Analizando… {done} de {total} imágenes','Analyse… {done} sur {total} images','Analyse… {done} von {total} Bildern','正在分析… {done}/{total} 张图片'],
  ['{done} of {total} images analyzed. The rest continue while Memora is open.','{done} de {total} imágenes analizadas. El resto continúa mientras Memora esté abierta.','{done} images sur {total} analysées. Le reste continue tant que Memora est ouverte.','{done} von {total} Bildern analysiert. Der Rest folgt, solange Memora geöffnet ist.','已分析 {done}/{total} 张图片，其余会在 Memora 打开时继续。'],
  ['All {total} images are analyzed.','Las {total} imágenes están analizadas.','Les {total} images sont analysées.','Alle {total} Bilder sind analysiert.','全部 {total} 张图片已分析。'],
  ['Remove all auto-organize results from this phone? Your own tags and folders are not affected. If auto-organize stays on, images are analyzed again.','¿Quitar todos los resultados de la organización automática de este teléfono? Tus etiquetas y carpetas no cambian. Si sigue activada, las imágenes se analizarán de nuevo.','Supprimer tous les résultats de l’organisation automatique de ce téléphone ? Vos tags et dossiers ne changent pas. Si elle reste activée, les images seront analysées à nouveau.','Alle Ergebnisse des automatischen Ordnens von diesem Telefon entfernen? Deine Tags und Ordner bleiben. Bleibt es eingeschaltet, werden die Bilder erneut analysiert.','从此手机移除所有自动整理结果？你的标签和文件夹不受影响。如果保持开启，图片会重新分析。'],
  ['Looking for duplicates…','Buscando duplicados…','Recherche de doublons…','Suche nach Duplikaten…','正在查找重复项…'],
  ['Comparing images… {done} of {total}','Comparando imágenes… {done} de {total}','Comparaison des images… {done} sur {total}','Bilder werden verglichen… {done} von {total}','正在比较图片… {done}/{total}'],
  ['No duplicate images were found.','No se encontraron imágenes duplicadas.','Aucune image en double trouvée.','Keine doppelten Bilder gefunden.','未找到重复图片。'],
  ['All pairs reviewed.','Todos los pares revisados.','Toutes les paires ont été examinées.','Alle Paare geprüft.','已检查所有配对。'],
  ['Same image','La misma imagen','Même image','Gleiches Bild','相同图片'],
  ['Nearly the same image','Casi la misma imagen','Presque la même image','Fast gleiches Bild','几乎相同的图片'],
  ['{kind} · pair {n} of {total}','{kind} · par {n} de {total}','{kind} · paire {n} sur {total}','{kind} · Paar {n} von {total}','{kind} · 第 {n}/{total} 对'],
  ['Keep this one','Conservar esta','Garder celle-ci','Diese behalten','保留这个'],
  ['Keep both','Conservar ambas','Garder les deux','Beide behalten','两个都保留'],
  ['Skip','Omitir','Passer','Überspringen','跳过'],
  ['Moved to the Bin','Movida a la Papelera','Placée dans la corbeille','In den Papierkorb verschoben','已移入回收站'],
  ['{n} images','{n} imágenes','{n} images','{n} Bilder','{n} 张图片'],
  ['Comparing photos…','Comparando fotos…','Comparaison des photos…','Fotos werden verglichen…','正在比较照片…'],
  ['Comparing photos… {n}%','Comparando fotos… {n}%','Comparaison des photos… {n} %','Fotos werden verglichen… {n} %','正在比较照片… {n}%'],
  ['No similar photos were found.','No se encontraron fotos parecidas.','Aucune photo similaire trouvée.','Keine ähnlichen Fotos gefunden.','未找到相似照片。'],
  ['{groups} groups of similar photos. Tap a photo to keep it or move it to the Bin.','{groups} grupos de fotos parecidas. Toca una foto para conservarla o moverla a la Papelera.','{groups} groupes de photos similaires. Touchez une photo pour la garder ou la placer dans la corbeille.','{groups} Gruppen ähnlicher Fotos. Tippe auf ein Foto, um es zu behalten oder in den Papierkorb zu verschieben.','{groups} 组相似照片。点按照片可保留或移入回收站。'],
  ['Move {n} to the Bin','Mover {n} a la Papelera','Placer {n} dans la corbeille','{n} in den Papierkorb','将 {n} 个移入回收站'],
  ['Move {n} entries to the Bin? You can restore them from the Bin for 30 days.','¿Mover {n} entradas a la Papelera? Puedes restaurarlas durante 30 días.','Placer {n} entrées dans la corbeille ? Vous pouvez les restaurer pendant 30 jours.','{n} Einträge in den Papierkorb verschieben? Du kannst sie 30 Tage lang wiederherstellen.','将 {n} 个条目移入回收站？30 天内可从回收站恢复。'],
  ['Move to the Bin','Mover a la Papelera','Placer dans la corbeille','In den Papierkorb','移入回收站'],
  ['Moved {n} entries to the Bin','{n} entradas movidas a la Papelera','{n} entrées placées dans la corbeille','{n} Einträge in den Papierkorb verschoben','已将 {n} 个条目移入回收站'],
  ['Clean up similar photos works in the Android app, after Auto-organize has analyzed your images.','Limpiar fotos parecidas funciona en la app de Android, después de que la organización automática analice tus imágenes.','Le nettoyage des photos similaires fonctionne dans l’app Android, une fois les images analysées.','Ähnliche Fotos aufräumen funktioniert in der Android-App, nachdem das automatische Ordnen deine Bilder analysiert hat.','“清理相似照片”适用于 Android 应用，需先完成自动整理分析。'],
  ['{n} photos are still being analyzed and are not compared yet.','{n} fotos todavía se están analizando y aún no se comparan.','{n} photos sont encore en cours d’analyse et pas encore comparées.','{n} Fotos werden noch analysiert und noch nicht verglichen.','{n} 张照片仍在分析中，尚未比较。'],
  ['Keep','Conservar','Garder','Behalten','保留'],
  ['Bin','Papelera','Corbeille','Papierkorb','回收站'],
  ['Entry','Entrada','Entrée','Eintrag','条目'],
  ['(No description)','(Sin descripción)','(Sans description)','(Keine Beschreibung)','（无描述）'],
  ['No','No','Non','Nein','否'],
  ['Save the current view','Guardar la vista actual','Enregistrer la vue actuelle','Aktuelle Ansicht speichern','保存当前视图'],
  ['Name','Nombre','Nom','Name','名称'],
  ['Only entries from','Solo entradas de','Seulement les entrées de','Nur Einträge aus','仅限此时间的条目'],
  ['Any time','Cualquier fecha','N’importe quand','Jederzeit','任何时间'],
  ['The last 7 days','Los últimos 7 días','Les 7 derniers jours','Die letzten 7 Tage','最近 7 天'],
  ['The last 30 days','Los últimos 30 días','Les 30 derniers jours','Die letzten 30 Tage','最近 30 天'],
  ['The last 90 days','Los últimos 90 días','Les 90 derniers jours','Die letzten 90 Tage','最近 90 天'],
  ['The last year','El último año','La dernière année','Das letzte Jahr','最近一年'],
  ['Only entries without a description','Solo entradas sin descripción','Seulement les entrées sans description','Nur Einträge ohne Beschreibung','仅限没有描述的条目'],
  ['Only entries without tags','Solo entradas sin etiquetas','Seulement les entrées sans tags','Nur Einträge ohne Tags','仅限没有标签的条目'],
  ['Only entries not in a folder','Solo entradas sin carpeta','Seulement les entrées sans dossier','Nur Einträge ohne Ordner','仅限不在文件夹中的条目'],
  ['New','Nueva','Nouvelle','Neu','新建'],
  ['Save search','Guardar búsqueda','Enregistrer la recherche','Suche speichern','保存搜索'],
  ['Save changes','Guardar cambios','Enregistrer les modifications','Änderungen speichern','保存更改'],
  ['Saves: {what}','Guarda: {what}','Enregistre : {what}','Speichert: {what}','保存：{what}'],
  ['everything','todo','tout','alles','全部'],
  ['last {n} days','últimos {n} días','{n} derniers jours','letzte {n} Tage','最近 {n} 天'],
  ['favourites','favoritos','favoris','Favoriten','收藏'],
  ['no description','sin descripción','sans description','ohne Beschreibung','无描述'],
  ['no tags','sin etiquetas','sans tags','ohne Tags','无标签'],
  ['not in a folder','sin carpeta','sans dossier','ohne Ordner','不在文件夹中'],
  ['No saved searches yet. Filter or search the Memo page, then save it here.','Aún no hay búsquedas guardadas. Filtra o busca en Notas y guárdalo aquí.','Aucune recherche enregistrée. Filtrez ou recherchez dans Notes, puis enregistrez ici.','Noch keine gespeicherten Suchen. Filtere oder suche in Notizen und speichere es hier.','还没有已保存的搜索。在备忘页筛选或搜索后在此保存。'],
  ['Delete the saved search “{name}”?','¿Eliminar la búsqueda guardada «{name}»?','Supprimer la recherche enregistrée « {name} » ?','Gespeicherte Suche „{name}“ löschen?','删除已保存的搜索“{name}”？'],
  ['You can keep up to {n} saved searches.','Puedes guardar hasta {n} búsquedas.','Vous pouvez garder jusqu’à {n} recherches.','Du kannst bis zu {n} Suchen speichern.','最多可保存 {n} 个搜索。'],
  ['Saved','Guardado','Enregistré','Gespeichert','已保存'],
  ['People','Personas','Personnes','Personen','人物'],
  ['Screenshots','Capturas de pantalla','Captures d’écran','Screenshots','截图'],
  ['Documents','Documentos','Documents','Dokumente','文档'],
  ['Pets & animals','Mascotas y animales','Animaux','Haustiere & Tiere','宠物与动物'],
  ['Food & drink','Comida y bebida','Nourriture et boissons','Essen & Trinken','美食饮品'],
  ['Nature','Naturaleza','Nature','Natur','自然'],
  ['Places','Lugares','Lieux','Orte','地点'],
  ['Vehicles','Vehículos','Véhicules','Fahrzeuge','交通工具'],
  ['Art & comics','Arte y cómics','Art et BD','Kunst & Comics','艺术与漫画'],
  ['Celebrations','Celebraciones','Fêtes','Feiern','庆祝活动'],
  ['Sports','Deportes','Sports','Sport','运动'],
]);

// Clean up: one group.
MemoI18n.addMessages([
  ['1 group of similar photos. Tap a photo to keep it or move it to the Bin.','1 grupo de fotos parecidas. Toca una foto para conservarla o moverla a la Papelera.','1 groupe de photos similaires. Touchez une photo pour la garder ou la placer dans la corbeille.','1 Gruppe ähnlicher Fotos. Tippe auf ein Foto, um es zu behalten oder in den Papierkorb zu verschieben.','1 组相似照片。点按照片可保留或移入回收站。'],
]);

// Share safely? offer before sharing.
MemoI18n.addMessages([
  ['Before sharing a photo with faces or personal text, offer to blur them first','Antes de compartir una foto con caras o texto personal, ofrecer desenfocarlos','Avant de partager une photo avec des visages ou du texte personnel, proposer de les flouter','Vor dem Teilen eines Fotos mit Gesichtern oder persönlichem Text anbieten, sie unscharf zu machen','分享含有人脸或个人文字的照片前，提示先模糊处理'],
  ['Share safely?','¿Compartir con seguridad?','Partager en sécurité ?','Sicher teilen?','安全分享？'],
  ['This image shows faces and text. Blur them before sharing?','Esta imagen muestra caras y texto. ¿Desenfocarlos antes de compartir?','Cette image montre des visages et du texte. Les flouter avant de partager ?','Dieses Bild zeigt Gesichter und Text. Vor dem Teilen unscharf machen?','此图片含有人脸和文字。分享前先模糊吗？'],
  ['This image shows faces. Blur them before sharing?','Esta imagen muestra caras. ¿Desenfocarlas antes de compartir?','Cette image montre des visages. Les flouter avant de partager ?','Dieses Bild zeigt Gesichter. Vor dem Teilen unscharf machen?','此图片含有人脸。分享前先模糊吗？'],
  ['This image shows text that may be personal. Blur it before sharing?','Esta imagen muestra texto que puede ser personal. ¿Desenfocarlo antes de compartir?','Cette image montre du texte peut-être personnel. Le flouter avant de partager ?','Dieses Bild zeigt möglicherweise persönlichen Text. Vor dem Teilen unscharf machen?','此图片可能含有个人文字。分享前先模糊吗？'],
  ['Don’t ask again','No volver a preguntar','Ne plus demander','Nicht mehr fragen','不再询问'],
  ['You can turn this back on in Privacy.','Puedes volver a activarlo en Privacidad.','Vous pouvez le réactiver dans Confidentialité.','Du kannst es unter Datenschutz wieder einschalten.','可在“隐私”中重新开启。'],
  ['Share as is','Compartir tal cual','Partager tel quel','So teilen','直接分享'],
  ['Blur first','Desenfocar primero','Flouter d’abord','Erst unscharf machen','先模糊'],
  // ── Image Editor: looks, six dials, curves, steps ──
  ['Curves','Curvas','Courbes','Kurven','曲线'],
  ['Warmth','Calidez','Chaleur','Wärme','色温'],
  ['Hue','Tono','Teinte','Farbton','色相'],
  ['Looks','Estilos','Styles','Looks','风格'],
  ['Mono','Mono','Mono','Mono','黑白'],
  ['Warm','Cálido','Chaud','Warm','暖色'],
  ['Cool','Frío','Froid','Kühl','冷色'],
  ['Faded','Desvaído','Délavé','Verblasst','褪色'],
  ['Punch','Intenso','Éclatant','Kräftig','鲜明'],
  ['Curve','Curva','Courbe','Kurve','曲线'],
  ['Tone curve','Curva de tonos','Courbe des tons','Tonwertkurve','色调曲线'],
  ['Tap to add a point and drag it. Double-tap a point, or drag it off the square, to remove it.','Toca para añadir un punto y arrástralo. Toca dos veces un punto, o sácalo del cuadro, para quitarlo.','Touchez pour ajouter un point et faites-le glisser. Touchez deux fois un point, ou sortez-le du carré, pour le retirer.','Tippe, um einen Punkt hinzuzufügen, und ziehe ihn. Doppeltippe einen Punkt oder ziehe ihn aus dem Quadrat, um ihn zu entfernen.','点按添加控制点并拖动。双击控制点或把它拖出方框即可删除。'],
  ['Reset all curves','Restablecer todas las curvas','Réinitialiser toutes les courbes','Alle Kurven zurücksetzen','重置所有曲线'],
  ['Steps','Pasos','Étapes','Schritte','步骤'],
  ['Back to latest','Volver al último','Revenir au dernier','Zurück zum neuesten','回到最新'],
  ['Showing the original. A new edit replaces all {total} steps.','Mostrando el original. Una nueva edición sustituye los {total} pasos.','Original affiché. Une nouvelle modification remplace les {total} étapes.','Original wird angezeigt. Eine neue Bearbeitung ersetzt alle {total} Schritte.','正在显示原图。新的编辑会替换全部 {total} 个步骤。'],
  ['Showing step {n} of {total}. A new edit replaces the steps after it.','Mostrando el paso {n} de {total}. Una nueva edición sustituye los pasos posteriores.','Étape {n} sur {total} affichée. Une nouvelle modification remplace les étapes suivantes.','Schritt {n} von {total} wird angezeigt. Eine neue Bearbeitung ersetzt die Schritte danach.','正在显示第 {n} 步（共 {total} 步）。新的编辑会替换其后的步骤。'],
  ['Remove step {n}','Quitar el paso {n}','Retirer l’étape {n}','Schritt {n} entfernen','删除第 {n} 步'],
  ['Rotate {deg}°','Girar {deg}°','Pivoter de {deg}°','Um {deg}° drehen','旋转 {deg}°'],
  ['Curves · {channels}','Curvas · {channels}','Courbes · {channels}','Kurven · {channels}','曲线 · {channels}'],
]);
