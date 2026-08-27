import json
import time
from flask import Blueprint, request, Response, stream_with_context, current_app
from ..models.conversation import Message
from ..services.nlp_service import NLPService
from ..utils.error_handlers import success_response, error_response, APIError
from ..utils.helpers import generate_id, sanitize_input, estimate_tokens

chat_bp = Blueprint("chat_routes", __name__, url_prefix="/api")


@chat_bp.route("/chat", methods=["POST"])
def send_message():
    """Handles conversational chat messages and returns AI response."""
    data = request.get_json(silent=True)
    if not data:
        raise APIError("Invalid or missing JSON payload in request body.", 400)

    prompt = sanitize_input(data.get("message", ""))
    conv_id = data.get("conversation_id") or generate_id("chat-")
    model = data.get("model") or current_app.config.get("DEFAULT_MODEL", "gemini-3.7-flash")
    attachments = data.get("attachments", [])

    if not prompt and not attachments:
        raise APIError("Message text or file attachment is required.", 400)

    memory_service = current_app.memory_service
    gemini_service = current_app.gemini_service

    # Create user message
    user_msg = Message(
        id=generate_id("msg-"),
        role="user",
        content=prompt,
        author_name=data.get("author_name", "Sarah Johnson"),
        attachments=attachments,
        tokens=estimate_tokens(prompt),
    )
    memory_service.add_message(conv_id, user_msg)

    # Get conversation history for context
    conv = memory_service.get_conversation(conv_id)
    history = [m.to_dict() for m in conv.messages[:-1]] if conv else []

    # Augment prompt if text attachment preview exists
    effective_prompt = prompt
    for att in attachments:
        if att.get("preview_text"):
            effective_prompt += f"\n\n[Attached File Content ({att.get('original_name', 'file')}):\n{att.get('preview_text')}]"

    # Generate response
    ai_result = gemini_service.generate_response(
        prompt=effective_prompt,
        history=history,
        model=model,
    )

    ai_text = ai_result.get("text", "")
    intent_data = ai_result.get("intent", NLPService.detect_intent(prompt))

    # Save AI message to conversation memory
    ai_msg = Message(
        id=generate_id("msg-"),
        role="assistant",
        content=ai_text,
        author_name="Flow AI",
        intent=intent_data.get("primary_intent"),
        tokens=ai_result.get("tokens", estimate_tokens(ai_text)),
        metadata={
            "model_used": ai_result.get("model_used"),
            "provider": ai_result.get("provider"),
            "sentiment": intent_data.get("sentiment"),
            "keywords": intent_data.get("keywords", []),
        }
    )
    memory_service.add_message(conv_id, ai_msg)

    return success_response({
        "conversation_id": conv_id,
        "user_message": user_msg.to_dict(),
        "ai_message": ai_msg.to_dict(),
        "intent": intent_data,
        "model_used": ai_result.get("model_used"),
        "provider": ai_result.get("provider"),
    })


@chat_bp.route("/chat/stream", methods=["GET"])
def stream_message():
    """Streams AI message response chunk by chunk using Server-Sent Events (SSE)."""
    prompt = request.args.get("message", "").strip()
    conv_id = request.args.get("conversation_id", "") or generate_id("chat-")
    model = request.args.get("model", "") or current_app.config.get("DEFAULT_MODEL", "gemini-3.7-flash")

    if not prompt:
        return error_response("Query parameter 'message' is required for streaming.", 400)

    memory_service = current_app.memory_service
    gemini_service = current_app.gemini_service

    # Add user message
    user_msg = Message(
        id=generate_id("msg-"),
        role="user",
        content=prompt,
        author_name="Sarah Johnson",
        tokens=estimate_tokens(prompt),
    )
    memory_service.add_message(conv_id, user_msg)

    conv = memory_service.get_conversation(conv_id)
    history = [m.to_dict() for m in conv.messages[:-1]] if conv else []

    def generate_events():
        accumulated_text = []
        try:
            for chunk in gemini_service.generate_stream(prompt, history, model=model):
                accumulated_text.append(chunk)
                yield f"data: {json.dumps({'chunk': chunk, 'done': False})}\n\n"

            full_text = "".join(accumulated_text)
            intent_data = NLPService.detect_intent(prompt)

            # Store completed assistant message in memory
            ai_msg = Message(
                id=generate_id("msg-"),
                role="assistant",
                content=full_text,
                author_name="Flow AI",
                intent=intent_data.get("primary_intent"),
                tokens=estimate_tokens(full_text),
            )
            memory_service.add_message(conv_id, ai_msg)

            yield f"data: {json.dumps({'done': True, 'conversation_id': conv_id, 'full_text': full_text})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e), 'done': True})}\n\n"

    return Response(
        stream_with_context(generate_events()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive"
        }
    )


@chat_bp.route("/analyze-intent", methods=["POST"])
def analyze_intent():
    """Analyzes a message for NLP intent, keywords, and sentiment without generating a full response."""
    data = request.get_json(silent=True) or {}
    text = data.get("text", "")
    if not text:
        raise APIError("Field 'text' is required.", 400)

    result = NLPService.detect_intent(text)
    return success_response(result)
