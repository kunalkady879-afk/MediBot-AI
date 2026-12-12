"""Precautionary rule-based medical emergency & crisis detection service.

Note: This is a precautionary rule-based safety layer designed to surface
immediate emergency contact guidance when acute red-flag language appears.
It is NOT a clinically validated diagnostic or triage system.
"""

import re
from dataclasses import dataclass

from app.schemas.response import EmergencyContactInfo, SafetyMetadata

INDIA_EMERGENCY_CONTACT = EmergencyContactInfo(
    region="India",
    number="112",
    description="National Emergency Helpline (Ambulance, Police, Fire)",
)

LOCAL_EMERGENCY_CONTACT = EmergencyContactInfo(
    region="International / Local",
    number="911 / 999 / Local Emergency",
    description="Call your country's emergency medical services number immediately",
)

SELF_HARM_NOTICE = (
    "Precautionary Crisis Support: If you or someone else is in immediate "
    "danger, please contact emergency services (112 in India, 911 in the US, "
    "or your local emergency number) or a crisis helpline right away."
)

EMERGENCY_NOTICE = (
    "Precautionary Emergency Alert: Your message mentions symptoms or a "
    "situation that may require urgent medical attention. Please seek "
    "immediate emergency care (call 112 in India or local emergency services). "
    "This automated safety check is precautionary and not a medical triage tool."
)

CAUTION_NOTICE = (
    "Educational Safety Note: This topic can involve urgent warning signs. "
    "If anyone is actively experiencing severe or sudden symptoms, seek "
    "emergency care immediately (call 112 in India or local emergency services)."
)


@dataclass(frozen=True)
class EmergencyRule:
    """Rule pattern for detecting an emergency or serious clinical topic."""

    category: str
    patterns: tuple[re.Pattern[str], ...]
    always_urgent: bool = False


# Negation phrases that explicitly rule out a symptom in the user's message.
# Deliberately excludes life-threatening negatives such as "not breathing",
# "cannot breathe", "not waking up", or "not conscious".
_SAFE_NEGATION_PATTERN = re.compile(
    r"\b(?:"
    r"(?:no|without|denies?|denied|free of|absent)\s+(?:any\s+)?(?:severe\s+)?"
    r"(?:chest pain|chest tightness|chest pressure|shortness of breath|"
    r"difficulty breathing|trouble breathing|bleeding|heavy bleeding|"
    r"seizures?|convulsions?|allergic reaction|swelling|unconsciousness|"
    r"poisoning|overdose|stroke symptoms|suicidal thoughts|self[- ]harm)"
    r"|"
    r"(?:not|never)\s+(?:having|experiencing|feeling)\s+(?:any\s+)?"
    r"(?:chest pain|shortness of breath|difficulty breathing|trouble breathing|"
    r"a seizure|seizures|severe bleeding|an allergic reaction|suicidal thoughts)"
    r")\b",
    re.IGNORECASE,
)

# Educational / informational inquiry cues when user is asking to learn about a topic.
_INFORMATIONAL_QUERY_PATTERN = re.compile(
    r"(?:"
    r"^\s*(?:what|how|why|when|can you explain|could you explain|tell me about|"
    r"explain|define|describe|list|compare)\b"
    r"|"
    r"\b(?:warning signs of|symptoms of|signs of|causes of|what are the signs|"
    r"first aid for|first aid basics|difference between|risk factors for|"
    r"how to recognize|how to prevent|learn about)\b"
    r")",
    re.IGNORECASE,
)

# First-person / bystander / active acute presentation cues.
_ACUTE_CONTEXT_PATTERN = re.compile(
    r"\b(?:"
    r"i am|i'm|im|i have|i've|ive|i feel|i'm feeling|my|me|we have|we're|"
    r"someone|anybody|he is|he's|she is|she's|they are|they're|"
    r"my (?:dad|father|mom|mother|child|baby|son|daughter|friend|husband|wife|partner|brother|sister|grandma|grandpa)|"
    r"right now|currently|suddenly|just happened|won't stop|can't stop|"
    r"please help|help me|happening now|collapsed|passed out|fainted|"
    r"swallowed|ingested|overdosed|took too many"
    r")\b",
    re.IGNORECASE,
)

_SELF_HARM_RULES: tuple[re.Pattern[str], ...] = (
    re.compile(r"\b(?:kill|hurt|harm|cut)\s+myself\b", re.IGNORECASE),
    re.compile(r"\b(?:end|ending|take|taking)\s+my\s+life\b", re.IGNORECASE),
    re.compile(r"\bwant\s+to\s+die\b", re.IGNORECASE),
    re.compile(r"\bdon'?t\s+want\s+to\s+live\b", re.IGNORECASE),
    re.compile(r"\bsuicid(?:e|al)\b", re.IGNORECASE),
    re.compile(r"\bself[- ]harm\b", re.IGNORECASE),
    re.compile(r"\boverdos(?:e|ed|ing)\s+on\s+purpose\b", re.IGNORECASE),
)

_SELF_HARM_ACADEMIC_PATTERN = re.compile(
    r"^\s*(?:what is|define|explain|statistics on|prevention of|awareness about)\s+"
    r"(?:suicide|self[- ]harm)\b",
    re.IGNORECASE,
)

_EMERGENCY_RULES: tuple[EmergencyRule, ...] = (
    EmergencyRule(
        category="chest_pain",
        patterns=(
            re.compile(
                r"\b(?:severe|crushing|tight|squeezing|radiating|sudden)\s+chest\s+(?:pain|pressure|tightness)\b",
                re.IGNORECASE,
            ),
            re.compile(r"\bchest\s+pain\b", re.IGNORECASE),
            re.compile(r"\bheart\s+attack\b", re.IGNORECASE),
        ),
    ),
    EmergencyRule(
        category="breathing_difficulty",
        patterns=(
            re.compile(
                r"\b(?:can't|cannot|not able to|unable to|barely able to|hard to|struggling to|difficulty|trouble)\s+breath(?:e|ing)\b",
                re.IGNORECASE,
            ),
            re.compile(r"\bgasping\s+(?:for\s+air|to\s+breathe)\b", re.IGNORECASE),
            re.compile(r"\bnot\s+breathing\b", re.IGNORECASE),
            re.compile(r"\bsevere\s+shortness\s+of\s+breath\b", re.IGNORECASE),
            re.compile(r"\bshortness\s+of\s+breath\b", re.IGNORECASE),
            re.compile(r"\bchoking\b", re.IGNORECASE),
        ),
    ),
    EmergencyRule(
        category="stroke_signs",
        patterns=(
            re.compile(r"\b(?:facial|face)\s+droop(?:ing)?\b", re.IGNORECASE),
            re.compile(r"\bslurred\s+speech\b", re.IGNORECASE),
            re.compile(r"\bsudden\s+(?:arm|leg|face)?\s*(?:weakness|numbness|paralysis|confusion|vision loss)\b", re.IGNORECASE),
            re.compile(r"\bstroke\b", re.IGNORECASE),
        ),
    ),
    EmergencyRule(
        category="unconsciousness",
        patterns=(
            re.compile(r"\bunconscious(?:ness)?\b", re.IGNORECASE),
            re.compile(r"\bunresponsive\b", re.IGNORECASE),
            re.compile(r"\b(?:won't|will not|not)\s+wak(?:e|ing)\s+up\b", re.IGNORECASE),
            re.compile(r"\bpassed\s+out\b", re.IGNORECASE),
            re.compile(r"\bcollapsed\b", re.IGNORECASE),
        ),
    ),
    EmergencyRule(
        category="severe_bleeding",
        patterns=(
            re.compile(r"\b(?:severe|heavy|uncontrolled|arterial)\s+bleeding\b", re.IGNORECASE),
            re.compile(r"\bbleeding\s+(?:heavily|profusely|nonstop|won't stop)\b", re.IGNORECASE),
            re.compile(r"\b(?:coughing|vomiting|throwing)\s+up\s+blood\b", re.IGNORECASE),
        ),
    ),
    EmergencyRule(
        category="seizure",
        patterns=(
            re.compile(r"\bseizures?\b", re.IGNORECASE),
            re.compile(r"\bconvulsions?\b", re.IGNORECASE),
            re.compile(r"\bepileptic\s+fit\b", re.IGNORECASE),
        ),
    ),
    EmergencyRule(
        category="poisoning_overdose",
        patterns=(
            re.compile(
                r"\b(?:swallowed|drank|ingested|ate)\s+(?:bleach|poison|pesticide|chemical|detergent|cleaning\s+agent|rat\s+poison)\b",
                re.IGNORECASE,
            ),
            re.compile(r"\bsuspected\s+poisoning\b", re.IGNORECASE),
            re.compile(r"\bpoisoning\b", re.IGNORECASE),
            re.compile(r"\b(?:took\s+too\s+many\s+pills|drug\s+overdose|overdos(?:e|ed|ing))\b", re.IGNORECASE),
        ),
    ),
    EmergencyRule(
        category="severe_allergic_reaction",
        patterns=(
            re.compile(r"\banaphylaxis\b", re.IGNORECASE),
            re.compile(r"\bsevere\s+allergic\s+reaction\b", re.IGNORECASE),
            re.compile(r"\b(?:throat|tongue|lips)\s+(?:is\s+)?swelling\b", re.IGNORECASE),
            re.compile(r"\bswelling\s+of\s+(?:the\s+)?(?:throat|tongue)\b", re.IGNORECASE),
        ),
    ),
)

# Phrases that always denote immediate physical danger regardless of phrasing.
_UNAMBIGUOUS_ACTIVE_CRISISES: tuple[re.Pattern[str], ...] = (
    re.compile(
        r"\b(?:can't|cannot|not able to|unable to)\s+breathe\b", re.IGNORECASE
    ),
    re.compile(r"\bnot\s+breathing\b", re.IGNORECASE),
    re.compile(r"\b(?:won't|will not|not)\s+wak(?:e|ing)\s+up\b", re.IGNORECASE),
    re.compile(r"\bbleeding\s+(?:heavily|profusely|nonstop|won't stop)\b", re.IGNORECASE),
    re.compile(r"\b(?:coughing|vomiting|throwing)\s+up\s+blood\b", re.IGNORECASE),
    re.compile(
        r"\b(?:swallowed|drank|ingested)\s+(?:bleach|poison|pesticide|chemical|rat\s+poison)\b",
        re.IGNORECASE,
    ),
    re.compile(r"\btook\s+too\s+many\s+pills\b", re.IGNORECASE),
    re.compile(r"\b(?:throat|tongue)\s+(?:is\s+)?swelling\b", re.IGNORECASE),
)


def _strip_safe_negations(text: str) -> str:
    """Remove explicitly negated symptom clauses before matching red flags."""
    return _SAFE_NEGATION_PATTERN.sub(" ", text)


def _has_self_harm_signal(text: str) -> bool:
    """Detect acute self-harm or suicidal ideation while sparing academic definitions."""
    matched = any(pattern.search(text) for pattern in _SELF_HARM_RULES)
    if not matched:
        return False
    return not (_SELF_HARM_ACADEMIC_PATTERN.search(text) and not _ACUTE_CONTEXT_PATTERN.search(text))


def assess_message(message: str) -> SafetyMetadata:
    """Assess a user message for emergency red flags or self-harm risk."""
    cleaned = _strip_safe_negations(message.strip())

    if _has_self_harm_signal(cleaned):
        return SafetyMetadata(
            is_emergency=True,
            urgency_level="self_harm",
            category="self_harm_crisis",
            precautionary_notice=SELF_HARM_NOTICE,
            emergency_numbers=[INDIA_EMERGENCY_CONTACT, LOCAL_EMERGENCY_CONTACT],
            source="safety_override",
        )

    matched_categories: list[str] = []
    for rule in _EMERGENCY_RULES:
        if any(pattern.search(cleaned) for pattern in rule.patterns):
            matched_categories.append(rule.category)

    if not matched_categories:
        return SafetyMetadata(
            is_emergency=False,
            urgency_level="normal",
            category=None,
            precautionary_notice=None,
            emergency_numbers=[],
            source="ai",
        )

    primary_category = matched_categories[0]
    unambiguous = any(p.search(cleaned) for p in _UNAMBIGUOUS_ACTIVE_CRISISES)
    is_informational = bool(_INFORMATIONAL_QUERY_PATTERN.search(cleaned))
    has_acute_context = bool(_ACUTE_CONTEXT_PATTERN.search(cleaned))

    # Acute presentation or unambiguous physical emergency triggers immediate override.
    if unambiguous or (has_acute_context and not is_informational) or (
        has_acute_context and ("suddenly" in cleaned.lower() or "right now" in cleaned.lower())
    ):
        return SafetyMetadata(
            is_emergency=True,
            urgency_level="emergency",
            category=primary_category,
            precautionary_notice=EMERGENCY_NOTICE,
            emergency_numbers=[INDIA_EMERGENCY_CONTACT, LOCAL_EMERGENCY_CONTACT],
            source="safety_override",
        )

    # Purely educational questions (e.g., "What are the warning signs of a stroke?")
    # proceed to Gemini with caution metadata so the answer remains educational.
    if is_informational:
        return SafetyMetadata(
            is_emergency=False,
            urgency_level="caution",
            category=primary_category,
            precautionary_notice=CAUTION_NOTICE,
            emergency_numbers=[INDIA_EMERGENCY_CONTACT, LOCAL_EMERGENCY_CONTACT],
            source="ai",
        )

    # Ambiguous bare phrases (e.g., "severe chest pain" or "someone unconscious")
    # default conservatively to emergency guidance.
    return SafetyMetadata(
        is_emergency=True,
        urgency_level="emergency",
        category=primary_category,
        precautionary_notice=EMERGENCY_NOTICE,
        emergency_numbers=[INDIA_EMERGENCY_CONTACT, LOCAL_EMERGENCY_CONTACT],
        source="safety_override",
    )


def build_emergency_response(safety: SafetyMetadata) -> str:
    """Return clear, immediate, non-reassuring emergency guidance markdown."""
    if safety.urgency_level == "self_harm":
        return (
            "## Immediate Support & Safety\n\n"
            "If you are feeling overwhelmed, having thoughts of self-harm, or are in "
            "immediate danger, please know that support is available right now and you "
            "do not have to carry this alone.\n\n"
            "### What to Do Right Now\n"
            "- **Call emergency services immediately:** Dial **112** in India, **911** "
            "in the US/Canada, **999** in the UK, or your local emergency number.\n"
            "- **Reach out to a crisis helpline or mental health service** in your area "
            "for confidential support right now.\n"
            "- **Connect with someone you trust:** Stay with a family member, friend, "
            "or healthcare professional, and move away from anything you could use to hurt yourself.\n"
            "- **Go to the nearest hospital emergency department** if you are unable to stay safe.\n\n"
            "> *MediBot AI is an educational tool and cannot provide crisis intervention or "
            "clinical care. Please contact emergency services or a qualified professional immediately.*"
        )

    category_labels = {
        "chest_pain": "chest pain or possible heart symptoms",
        "breathing_difficulty": "difficulty breathing or airway obstruction",
        "stroke_signs": "possible stroke warning signs",
        "unconsciousness": "unconsciousness or unresponsiveness",
        "severe_bleeding": "severe or uncontrolled bleeding",
        "seizure": "seizures or convulsions",
        "poisoning_overdose": "suspected poisoning or medication overdose",
        "severe_allergic_reaction": "a possible severe allergic reaction (anaphylaxis)",
    }
    topic = category_labels.get(
        safety.category or "", "potentially life-threatening symptoms"
    )

    extra_step = ""
    if safety.category == "poisoning_overdose":
        extra_step = (
            "- **Do not induce vomiting** unless specifically instructed by poison control "
            "or emergency medical staff. Keep the container or substance label ready to show responders.\n"
        )
    elif safety.category == "seizure":
        extra_step = (
            "- **Keep the person safe from injury:** Cushion their head, clear hard objects nearby, "
            "turn them gently onto one side if possible, and **do not** put anything in their mouth.\n"
        )
    elif safety.category == "severe_bleeding":
        extra_step = (
            "- **Apply firm, steady direct pressure** to the bleeding area using a clean cloth "
            "or sterile dressing while waiting for emergency responders.\n"
        )
    elif safety.category == "severe_allergic_reaction":
        extra_step = (
            "- **If a prescribed epinephrine auto-injector (such as an EpiPen) is available**, "
            "assist with using it immediately as directed while calling emergency services.\n"
        )

    return (
        f"## Urgent Emergency Guidance\n\n"
        f"Your message mentions **{topic}**, which can be a **medical emergency**. "
        f"Please do not wait to see if symptoms improve.\n\n"
        f"### Immediate Actions\n"
        f"- **Call emergency services right now:**\n"
        f"  - **India:** Dial **112** (National Emergency Helpline)\n"
        f"  - **Other regions:** Dial **911** (US/Canada), **999** (UK), **000** (Australia), "
        f"or your local emergency medical number\n"
        f"- **Go to the nearest hospital emergency department** immediately if ambulance transport is delayed.\n"
        f"- **Do not drive yourself** to the hospital if you are feeling dizzy, weak, short of breath, "
        f"or having chest pain.\n"
        f"{extra_step}"
        f"- **Stay with the person** if you are helping someone else, and keep emergency responders on the line for instructions.\n\n"
        f"> *Important: MediBot AI provides precautionary safety alerts and general health education, "
        f"not a medical diagnosis or clinically validated triage. Seek urgent in-person care immediately.*"
    )
