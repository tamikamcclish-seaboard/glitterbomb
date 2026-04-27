"""
Business Process Flow Generator — Flask Web Interface (Phase 2)
Local desktop deployment with vanilla HTML/CSS/JS frontend
"""

import os
import sys
import json
import uuid
import subprocess
import tempfile
import logging
from pathlib import Path
from flask import Flask, render_template, request, jsonify, send_file
from werkzeug.utils import secure_filename

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Flask app setup
app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 10 * 1024 * 1024  # 10 MB max upload

# Configuration
PYTHON_EXE = r"c:\Program Files\Python312\python.exe"
BPFG_ROOT = Path(__file__).parent.parent
CLI_MODULE = BPFG_ROOT / "src" / "cli.py"
UPLOAD_FOLDER = Path(__file__).parent / "uploads"
OUTPUT_FOLDER = Path(__file__).parent / "output"
ALLOWED_EXTENSIONS = {'txt', 'docx', 'xlsx', 'pdf'}

# Create folders if they don't exist
UPLOAD_FOLDER.mkdir(exist_ok=True)
OUTPUT_FOLDER.mkdir(exist_ok=True)

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def run_python_cli(input_arg, input_type="upload"):
    """
    Call the Phase 1 Python CLI via subprocess
    
    Args:
        input_arg: File path (upload/paste) or text content (paste/chat)
        input_type: "upload", "paste", or "chat"
    
    Returns:
        Tuple (success: bool, output_path: str or None, error_msg: str or None)
    """
    try:
        output_filename = f"diagram_{uuid.uuid4().hex[:8]}.vsdx"
        output_path = OUTPUT_FOLDER / output_filename
        
        # Build CLI command
        cmd = [
            PYTHON_EXE,
            "-m", "src.cli",
            f"--output", str(output_path),
            "--provider", "none"  # Rule-based extraction (no LLM)
        ]
        
        if input_type == "upload":
            cmd.extend(["--upload", input_arg])
        elif input_type == "paste":
            cmd.extend(["--paste", input_arg])
        elif input_type == "chat":
            # Chat uses --paste since --chat is interactive (stdin)
            cmd.extend(["--paste", input_arg])
        
        logger.info(f"Running CLI: {' '.join(cmd)}")
        
        # Run subprocess
        result = subprocess.run(
            cmd,
            cwd=str(BPFG_ROOT),
            capture_output=True,
            text=True,
            timeout=60
        )
        
        if result.returncode == 0 and output_path.exists():
            logger.info(f"Diagram generated: {output_filename}")
            return True, str(output_path), None
        else:
            # Extract meaningful error from CLI output
            full_output = (result.stderr or "") + "\n" + (result.stdout or "")
            logger.error(f"CLI failed (exit code {result.returncode})")
            logger.error(f"CLI stdout: {result.stdout}")
            logger.error(f"CLI stderr: {result.stderr}")
            
            # Try to find a user-friendly error message
            if "No module named" in full_output:
                error_msg = "Python dependency missing. Check server logs."
            elif "exists" in full_output.lower() and "path" in full_output.lower():
                error_msg = "File path issue. The uploaded file may not be accessible."
            elif "Invalid value" in full_output:
                error_msg = full_output.strip()
            else:
                # Return the raw error for debugging
                error_msg = full_output.strip() or "Unknown error (exit code: {})".format(result.returncode)
            
            return False, None, error_msg
    
    except subprocess.TimeoutExpired:
        return False, None, "Processing timed out (>60 seconds). Try a smaller document."
    except Exception as e:
        logger.exception("Exception running CLI")
        return False, None, str(e)

# ===== Routes =====

@app.route('/')
def index():
    """Serve main HTML"""
    return render_template('index.html')

@app.route('/api/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({"status": "ok", "version": "2.0"})

@app.route('/api/paste', methods=['POST'])
def api_paste():
    """Handle text paste"""
    try:
        data = request.get_json()
        text = data.get('text', '').strip()
        
        if not text:
            return jsonify({"error": "No text provided"}), 400
        
        if len(text) > 5000:
            return jsonify({"error": "Text too long (max 5,000 characters)"}), 400
        
        logger.info(f"Text pasted ({len(text)} chars)")
        
        # Run CLI
        success, output_path, error_msg = run_python_cli(text, "paste")
        
        if success:
            return jsonify({
                "success": True,
                "diagram_id": Path(output_path).stem,
                "output_file": Path(output_path).name
            })
        else:
            return jsonify({"error": error_msg or "Failed to generate diagram"}), 500
    
    except Exception as e:
        logger.exception("Exception in /api/paste")
        return jsonify({"error": str(e)}), 500

@app.route('/api/export/<diagram_id>', methods=['GET'])
def api_export(diagram_id):
    """Download diagram as .vsdx file"""
    try:
        # Find the file
        output_file = OUTPUT_FOLDER / f"{diagram_id}.vsdx"
        
        if not output_file.exists():
            return jsonify({"error": "File not found"}), 404
        
        logger.info(f"Exporting: {output_file.name}")
        
        return send_file(
            str(output_file),
            mimetype='application/octet-stream',
            as_attachment=True,
            download_name=f"process_flow_{diagram_id}.vsdx"
        )
    
    except Exception as e:
        logger.exception("Exception in /api/export")
        return jsonify({"error": str(e)}), 500

@app.errorhandler(404)
def not_found(e):
    """Handle 404 errors"""
    return jsonify({"error": "Not found"}), 404

@app.errorhandler(500)
def server_error(e):
    """Handle 500 errors"""
    return jsonify({"error": "Internal server error"}), 500

# ===== Main =====

if __name__ == '__main__':
    logger.info("Starting Business Process Flow Generator — Web Interface")
    logger.info(f"Python CLI: {PYTHON_EXE}")
    logger.info(f"BPFG Root: {BPFG_ROOT}")
    logger.info(f"Upload folder: {UPLOAD_FOLDER}")
    logger.info(f"Output folder: {OUTPUT_FOLDER}")
    
    # Check prerequisites
    if not Path(PYTHON_EXE).exists():
        logger.error(f"Python executable not found: {PYTHON_EXE}")
        sys.exit(1)
    
    if not BPFG_ROOT.exists():
        logger.error(f"BPFG root not found: {BPFG_ROOT}")
        sys.exit(1)
    
    # Start Flask server
    app.run(
        host='localhost',
        port=5000,
        debug=True,
        use_reloader=False  # Disable reloader to avoid subprocess issues
    )
