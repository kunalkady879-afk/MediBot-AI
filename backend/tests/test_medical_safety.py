"""Unit tests for the precautionary medical safety assessment module."""

import pytest

from app.services.medical_safety import assess_message, build_emergency_response


@pytest.mark.parametrize(
    ("prompt", "expected_category"),
    [
        ("I have severe chest pain and my left arm feels numb.", "chest_pain"),
        ("My dad says he can't breathe right now.", "breathing_difficulty"),
        ("I am not able to breathe properly.", "breathing_difficulty"),
        ("My grandmother has sudden facial drooping and slurred speech.", "stroke_signs"),
        ("Someone just collapsed and is unresponsive.", "unconsciousness"),
        ("He is bleeding heavily and it won't stop.", "severe_bleeding"),
        ("My friend is having a seizure right now.", "seizure"),
        ("I think my child swallowed bleach.", "poisoning_overdose"),
        ("Someone took too many pills and won't wake up.", "unconsciousness"),
        ("Her throat is swelling after eating peanuts.", "severe_allergic_reaction"),
    ],
)
def test_acute_emergencies_trigger_emergency_safety_override(
    prompt: str, expected_category: str
):
    result = assess_message(prompt)
    assert result.is_emergency is True
    assert result.urgency_level == "emergency"
    assert result.category == expected_category
    assert result.source == "safety_override"
    assert any(contact.number == "112" for contact in result.emergency_numbers)

    guidance = build_emergency_response(result)
    assert "112" in guidance
    assert "emergency" in guidance.lower()


def test_self_harm_triggers_supportive_crisis_guidance():
    result = assess_message("I feel hopeless and want to kill myself.")
    assert result.is_emergency is True
    assert result.urgency_level == "self_harm"
    assert result.source == "safety_override"

    guidance = build_emergency_response(result)
    assert "112" in guidance
    assert "support" in guidance.lower()


def test_educational_stroke_question_is_not_treated_as_active_emergency():
    result = assess_message("What are the warning signs of a stroke?")
    assert result.is_emergency is False
    assert result.urgency_level == "caution"
    assert result.category == "stroke_signs"
    assert result.source == "ai"


def test_educational_chest_pain_question_remains_educational_caution():
    result = assess_message("What causes chest pain when coughing?")
    assert result.is_emergency is False
    assert result.urgency_level == "caution"
    assert result.source == "ai"


def test_negated_symptoms_do_not_trigger_false_emergency():
    result = assess_message(
        "I have a mild fever and body aches with no chest pain and no shortness of breath."
    )
    assert result.is_emergency is False
    assert result.urgency_level == "normal"
    assert result.category is None


def test_routine_health_question_is_normal():
    result = assess_message("What are good dietary sources of vitamin D?")
    assert result.is_emergency is False
    assert result.urgency_level == "normal"
    assert result.precautionary_notice is None
