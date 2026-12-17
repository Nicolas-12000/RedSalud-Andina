#!/usr/bin/env bash
set -euo pipefail

readonly REGION="us-east-1"
readonly POOL="us-east-1_lVyNGD1mA"
readonly CLIENT="13oi93hevp6skgvbtetke21fdg"
readonly BASE="https://luzeeqq3bi.execute-api.us-east-1.amazonaws.com"
readonly USERS_SECRET="redsalud-dreamteam/demo-role-users"
readonly MANIFEST_SECRET="redsalud-dreamteam/demo-seed-expanded"

credentials="$(aws secretsmanager get-secret-value --region "$REGION" --secret-id "$USERS_SECRET" --query SecretString --output text)"

password_for() {
  jq -r --arg email "$1" '.users[] | select(.email == $email) | .password' <<<"$credentials"
}

token_for() {
  local email="$1"
  local password
  password="$(password_for "$email")"
  aws cognito-idp initiate-auth --region "$REGION" --client-id "$CLIENT" --auth-flow USER_PASSWORD_AUTH \
    --auth-parameters "USERNAME=$email,PASSWORD=$password" --query 'AuthenticationResult.IdToken' --output text
}

subject_for() {
  aws cognito-idp admin-get-user --region "$REGION" --user-pool-id "$POOL" --username "$1" \
    --query 'UserAttributes[?Name==`sub`]|[0].Value' --output text
}

api() {
  local token="$1" method="$2" route="$3" data="${4:-}"
  local response http_code body
  if [[ -n "$data" ]]; then
    response="$(curl -sS -w $'\n%{http_code}' -X "$method" -H "Authorization: Bearer $token" \
      -H 'Content-Type: application/json' --data "$data" "$BASE$route")"
  else
    response="$(curl -sS -w $'\n%{http_code}' -X "$method" -H "Authorization: Bearer $token" "$BASE$route")"
  fi
  http_code="${response##*$'\n'}"
  body="${response%$'\n'*}"
  if [[ "$http_code" != 2* ]]; then
    printf 'Error %s %s -> HTTP %s\n%s\n' "$method" "$route" "$http_code" "$body" >&2
    return 1
  fi
  printf '%s' "$body"
}

uuid() { uuidgen | tr '[:upper:]' '[:lower:]'; }
iso_at() {
  jq -nr --arg base "$1" --argjson seconds "$2" '$base | fromdateiso8601 + $seconds | todateiso8601'
}

readonly RURAL_EMAIL="medico.rural.dreamteam@example.com"
readonly SPECIALIST_EMAIL="especialista.dreamteam@example.com"
readonly MANAGER_EMAIL="gestor.dreamteam@example.com"
readonly ANA_EMAIL="paciente.ana.dreamteam@example.com"
readonly CARLOS_EMAIL="paciente.carlos.dreamteam@example.com"
readonly LUISA_EMAIL="paciente.luisa.dreamteam@example.com"

rural_token="$(token_for "$RURAL_EMAIL")"
specialist_token="$(token_for "$SPECIALIST_EMAIL")"
manager_token="$(token_for "$MANAGER_EMAIL")"
ana_token="$(token_for "$ANA_EMAIL")"
carlos_token="$(token_for "$CARLOS_EMAIL")"
luisa_token="$(token_for "$LUISA_EMAIL")"

patients=("$(subject_for "$ANA_EMAIL")" "$(subject_for "$CARLOS_EMAIL")" "$(subject_for "$LUISA_EMAIL")")
patient_tokens=("$ana_token" "$carlos_token" "$luisa_token")
patient_names=("Ana Torres" "Carlos Mendoza" "Luisa Ramírez")
reasons=(
  "Dolor precordial ocasional durante el esfuerzo"
  "Control de presión arterial y cefalea matutina"
  "Palpitaciones después de actividad física"
  "Seguimiento por dislipidemia y riesgo cardiovascular"
  "Mareo episódico al levantarse"
  "Control posterior a episodio de taquicardia"
)
diagnoses=(
  "Dolor torácico atípico en estudio"
  "Hipertensión arterial controlada"
  "Taquicardia sinusal probable"
  "Dislipidemia mixta"
  "Hipotensión ortostática leve"
  "Riesgo cardiovascular moderado"
)
vitals=(
  "TA 126/78 mmHg, FC 76 lpm, SpO2 98%, T 36.5 C"
  "TA 142/88 mmHg, FC 80 lpm, SpO2 97%, T 36.6 C"
  "TA 118/72 mmHg, FC 96 lpm, SpO2 99%, T 36.4 C"
  "TA 132/82 mmHg, FC 74 lpm, SpO2 98%, T 36.7 C"
  "TA 108/68 mmHg, FC 70 lpm, SpO2 99%, T 36.3 C"
  "TA 136/84 mmHg, FC 86 lpm, SpO2 97%, T 36.5 C"
)

episodes=()
episode_patients=()
episode_states=()

for i in $(seq 0 17); do
  patient_index=$((i % 3))
  content_index=$((i % 6))
  episode_id="$(uuid)"
  occurred_at="$(iso_at '2026-12-01T13:00:00Z' "$((i * 21600))")"
  state_index=$((i % 4))
  state="WAITING"
  events="$(jq -cn \
    --arg open "$(uuid)" --arg reason_event "$(uuid)" --arg vitals_event "$(uuid)" \
    --arg diagnosis_event "$(uuid)" --arg note_event "$(uuid)" \
    --arg episode "$episode_id" --arg patient "${patients[$patient_index]}" --arg occurred "$occurred_at" \
    --arg reason "${reasons[$content_index]}" --arg vitals "${vitals[$content_index]}" \
    --arg diagnosis "${diagnoses[$content_index]}" --arg name "${patient_names[$patient_index]}" \
    '[
      {eventId:$open,aggregateId:$episode,sequence:0,type:"EPISODE_OPENED",occurredAt:$occurred,patientId:$patient},
      {eventId:$reason_event,aggregateId:$episode,sequence:1,type:"FIELD_UPDATED",occurredAt:$occurred,field:"REASON",value:$reason},
      {eventId:$vitals_event,aggregateId:$episode,sequence:2,type:"FIELD_UPDATED",occurredAt:$occurred,field:"VITAL_SIGNS",value:$vitals},
      {eventId:$diagnosis_event,aggregateId:$episode,sequence:3,type:"FIELD_UPDATED",occurredAt:$occurred,field:"DIAGNOSIS",value:$diagnosis},
      {eventId:$note_event,aggregateId:$episode,sequence:4,type:"FIELD_UPDATED",occurredAt:$occurred,field:"NOTES",value:("Paciente " + $name + ". Datos simulados para demostración académica.")}
    ]')"
  sequence=5
  if (( state_index >= 1 )); then
    events="$(jq --arg id "$(uuid)" --arg at "$(iso_at "$occurred_at" 600)" '. + [{eventId:$id,aggregateId:.[0].aggregateId,sequence:5,type:"EPISODE_STATUS_CHANGED",occurredAt:$at,value:"ADMITTED"}]' <<<"$events")"
    state="ADMITTED"
    sequence=6
  fi
  if (( state_index >= 2 )); then
    events="$(jq --arg id "$(uuid)" --arg at "$(iso_at "$occurred_at" 1200)" --argjson seq "$sequence" '. + [{eventId:$id,aggregateId:.[0].aggregateId,sequence:$seq,type:"EPISODE_STATUS_CHANGED",occurredAt:$at,value:"IN_PROGRESS"}]' <<<"$events")"
    state="IN_PROGRESS"
    sequence=$((sequence + 1))
  fi
  if (( state_index >= 3 )); then
    events="$(jq --arg id "$(uuid)" --arg at "$(iso_at "$occurred_at" 2700)" --argjson seq "$sequence" '. + [{eventId:$id,aggregateId:.[0].aggregateId,sequence:$seq,type:"EPISODE_STATUS_CHANGED",occurredAt:$at,value:"COMPLETED"}]' <<<"$events")"
    state="COMPLETED"
  fi
  result="$(api "$rural_token" POST '/api/sync/events' "$events")"
  [[ "$(jq '[.[] | select(.status != "APPLIED")] | length' <<<"$result")" == "0" ]]
  episodes+=("$episode_id")
  episode_patients+=("${patients[$patient_index]}")
  episode_states+=("$state")
done

slots=()
for i in $(seq 0 17); do
  start="$(iso_at '2026-12-21T13:00:00Z' "$((i * 5400))")"
  end="$(iso_at "$start" 2700)"
  slot="$(api "$specialist_token" POST '/api/agenda/slots' "$(jq -cn --arg start "$start" --arg end "$end" '{startAt:$start,endAt:$end}')")"
  slots+=("$(jq -r .id <<<"$slot")")
done

consults=()
consult_states=()
bookings=()
for i in $(seq 0 14); do
  consult_id="$(uuid)"
  api "$rural_token" PUT "/api/interconsultas/$consult_id" \
    "$(jq -cn --arg episode "${episodes[$i]}" --arg patient "${episode_patients[$i]}" '{episodeId:$episode,patientId:$patient,specialty:"cardiology"}')" >/dev/null
  consult_state="REQUESTED"
  if (( i < 12 )); then
    booking_id="$(uuid)"
    api "$rural_token" POST "/api/interconsultas/$consult_id/schedule" \
      "$(jq -cn --arg booking "$booking_id" --arg slot "${slots[$i]}" '{bookingId:$booking,slotId:$slot}')" >/dev/null
    bookings+=("$booking_id")
    consult_state="SCHEDULED"
    if (( i < 8 )); then
      api "$specialist_token" POST "/api/interconsultas/$consult_id/attend" >/dev/null
      consult_state="ATTENDED"
    fi
    if (( i < 4 )); then
      api "$specialist_token" POST "/api/interconsultas/$consult_id/close" >/dev/null
      consult_state="CLOSED"
    fi
  fi
  consults+=("$consult_id")
  consult_states+=("$consult_state")
done

prescriptions=()
prescription_states=()
medications=(
  "Losartán 50 mg: una tableta cada 24 horas durante 30 días."
  "Atorvastatina 20 mg: una tableta nocturna durante 60 días."
  "Metoprolol 25 mg: media tableta cada 12 horas durante 30 días."
  "Ácido acetilsalicílico 100 mg: una tableta al día con alimentos."
  "Amlodipino 5 mg: una tableta cada 24 horas durante 30 días."
  "Medidas no farmacológicas: dieta baja en sodio y caminata diaria de 30 minutos."
)
for i in $(seq 0 8); do
  prescription_id="$(uuid)"
  api "$specialist_token" PUT "/api/prescriptions/$prescription_id" \
    "$(jq -cn --arg episode "${episodes[$i]}" --arg patient "${episode_patients[$i]}" --arg content "${medications[$((i % 6))]}" '{episodeId:$episode,patientId:$patient,content:$content}')" >/dev/null
  prescription_state="DRAFT"
  if (( i < 5 )); then
    api "$specialist_token" POST "/api/prescriptions/$prescription_id/sign" >/dev/null
    prescription_state="SIGNED"
  fi
  prescriptions+=("$prescription_id")
  prescription_states+=("$prescription_state")
done

for i in $(seq 0 8); do
  patient_index=$((i % 3))
  curl -fsS -H "Authorization: Bearer ${patient_tokens[$patient_index]}" \
    -H 'X-Access-Reason: Revisión de historia clínica en portal de demostración' \
    "$BASE/api/episodes/${episodes[$i]}" >/dev/null
done

episodes_json="$(for i in "${!episodes[@]}"; do jq -cn --arg id "${episodes[$i]}" --arg patient "${episode_patients[$i]}" --arg state "${episode_states[$i]}" '{id:$id,patientId:$patient,status:$state}'; done | jq -s .)"
consults_json="$(for i in "${!consults[@]}"; do jq -cn --arg id "${consults[$i]}" --arg state "${consult_states[$i]}" '{id:$id,status:$state}'; done | jq -s .)"
prescriptions_json="$(for i in "${!prescriptions[@]}"; do jq -cn --arg id "${prescriptions[$i]}" --arg state "${prescription_states[$i]}" '{id:$id,status:$state}'; done | jq -s .)"
slots_json="$(printf '%s\n' "${slots[@]}" | jq -R . | jq -s .)"
bookings_json="$(printf '%s\n' "${bookings[@]}" | jq -R . | jq -s .)"
pending="$(api "$manager_token" GET '/api/interconsultas/pending?olderThan=PT0S')"
analytics="$(api "$manager_token" GET '/api/analytics/centers')"

manifest="$(jq -cn --argjson episodes "$episodes_json" --argjson slots "$slots_json" \
  --argjson bookings "$bookings_json" --argjson consults "$consults_json" \
  --argjson prescriptions "$prescriptions_json" --argjson pending "$(jq 'length' <<<"$pending")" \
  --argjson centers "$(jq 'length' <<<"$analytics")" \
  '{createdAt:"2026-12-16",episodes:$episodes,slots:$slots,bookings:$bookings,consults:$consults,prescriptions:$prescriptions,pendingVisibleToManager:$pending,analyticsCenters:$centers}')"

if aws secretsmanager describe-secret --region "$REGION" --secret-id "$MANIFEST_SECRET" >/dev/null 2>&1; then
  aws secretsmanager put-secret-value --region "$REGION" --secret-id "$MANIFEST_SECRET" --secret-string "$manifest" >/dev/null
else
  aws secretsmanager create-secret --region "$REGION" --name "$MANIFEST_SECRET" \
    --description 'Expanded simulated clinical data identifiers for RedSalud DreamTeam' --secret-string "$manifest" \
    --tags Key=Estudiante,Value='johnatan.ruales@campusucc.edu.co' Key=Project,Value=RedSalud-DreamTeam Key=Owner,Value=DreamTeam Key=ManagedBy,Value=Codex >/dev/null
fi

jq '{episodes:(.episodes|length),episodeStates:(.episodes|group_by(.status)|map({(.[0].status):length})|add),slots:(.slots|length),bookings:(.bookings|length),consults:(.consults|length),consultStates:(.consults|group_by(.status)|map({(.[0].status):length})|add),prescriptions:(.prescriptions|length),prescriptionStates:(.prescriptions|group_by(.status)|map({(.[0].status):length})|add),pendingVisibleToManager,analyticsCenters}' <<<"$manifest"
