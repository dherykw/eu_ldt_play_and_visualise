{{- define "tool1.backendImage" -}}
{{- if .Values.images.useLocal -}}
{{ .Values.images.backend.image }}
{{- else -}}
{{ .Values.registry.host }}/{{ .Values.registry.repoBackend }}:{{ .Values.images.backend.tag }}
{{- end -}}
{{- end }}

{{- define "tool1.frontendImage" -}}
{{- if .Values.images.useLocal -}}
{{ .Values.images.frontend.image }}
{{- else -}}
{{ .Values.registry.host }}/{{ .Values.registry.repoFrontend }}:{{ .Values.images.frontend.tag }}
{{- end -}}
{{- end }}
