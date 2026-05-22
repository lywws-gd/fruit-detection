import os
import json
import hashlib
import uuid
import time
from datetime import datetime
from functools import wraps
from flask import Flask, request, jsonify, send_from_directory, session

app = Flask(__name__, static_folder='static', template_folder='templates')
app.secret_key = 'fruit-detection-secret-key-2024'

DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')
USERS_FILE = os.path.join(DATA_DIR, 'users.json')
RECORDS_FILE = os.path.join(DATA_DIR, 'records.json')
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), 'static', 'uploads')
os.makedirs(UPLOAD_DIR, exist_ok=True)


def init_data():
    if not os.path.exists(USERS_FILE):
        default_users = {
            "admin": {
                "password": hashlib.sha256("admin123".encode()).hexdigest(),
                "name": "管理员",
                "role": "admin",
                "created_at": datetime.now().isoformat()
            }
        }
        with open(USERS_FILE, 'w', encoding='utf-8') as f:
            json.dump(default_users, f, ensure_ascii=False, indent=2)

    if not os.path.exists(RECORDS_FILE):
        with open(RECORDS_FILE, 'w', encoding='utf-8') as f:
            json.dump([], f)


def load_users():
    with open(USERS_FILE, 'r', encoding='utf-8') as f:
        return json.load(f)


def save_users(users):
    with open(USERS_FILE, 'w', encoding='utf-8') as f:
        json.dump(users, f, ensure_ascii=False, indent=2)


def load_records():
    with open(RECORDS_FILE, 'r', encoding='utf-8') as f:
        return json.load(f)


def save_records(records):
    with open(RECORDS_FILE, 'w', encoding='utf-8') as f:
        json.dump(records, f, ensure_ascii=False, indent=2)


def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'username' not in session:
            return jsonify({"error": "请先登录"}), 401
        return f(*args, **kwargs)
    return decorated


@app.route('/')
def index():
    return send_from_directory('templates', 'index.html')


@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username', '').strip()
    password = data.get('password', '')

    if not username or not password:
        return jsonify({"error": "用户名和密码不能为空"}), 400

    users = load_users()
    user = users.get(username)
    if not user:
        return jsonify({"error": "用户名或密码错误"}), 401

    if user['password'] != hashlib.sha256(password.encode()).hexdigest():
        return jsonify({"error": "用户名或密码错误"}), 401

    session['username'] = username
    session['name'] = user['name']
    session['role'] = user['role']

    return jsonify({
        "success": True,
        "user": {
            "username": username,
            "name": user['name'],
            "role": user['role']
        }
    })


@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json()
    username = data.get('username', '').strip()
    password = data.get('password', '')
    name = data.get('name', '').strip()

    if not username or not password:
        return jsonify({"error": "用户名和密码不能为空"}), 400
    if len(username) < 3:
        return jsonify({"error": "用户名至少3个字符"}), 400
    if len(password) < 6:
        return jsonify({"error": "密码至少6个字符"}), 400

    users = load_users()
    if username in users:
        return jsonify({"error": "用户名已存在"}), 400

    users[username] = {
        "password": hashlib.sha256(password.encode()).hexdigest(),
        "name": name or username,
        "role": "user",
        "created_at": datetime.now().isoformat()
    }
    save_users(users)

    return jsonify({"success": True, "message": "注册成功，请登录"})


@app.route('/api/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({"success": True})


@app.route('/api/user', methods=['GET'])
@login_required
def get_user():
    return jsonify({
        "username": session['username'],
        "name": session['name'],
        "role": session['role']
    })


def analyze_maturity(filename):
    """
    Simulate fruit maturity detection.
    In production, this would call a trained ML model.
    """
    import random
    random.seed(hash(filename) % (2**32))

    fruit_types = ['apple', 'orange', 'peach', 'pear', 'grape', 'jujube', 'persimmon', 'pomegranate']
    fruit_names = {'apple': '苹果', 'orange': '橘子', 'peach': '桃子', 'pear': '梨',
                   'grape': '葡萄', 'jujube': '冬枣', 'persimmon': '柿子', 'pomegranate': '石榴'}

    fruit_type = random.choice(fruit_types)
    maturity_score = round(random.uniform(0.3, 1.0), 2)

    if maturity_score < 0.5:
        stage = '未成熟'
        stage_en = 'unripe'
        color = '#4CAF50'
        suggestion = '建议等待7-14天后再采摘'
        quality = '一般'
    elif maturity_score < 0.7:
        stage = '半成熟'
        stage_en = 'semi-ripe'
        color = '#FF9800'
        suggestion = '建议等待3-5天后再采摘'
        quality = '良好'
    elif maturity_score < 0.9:
        stage = '成熟'
        stage_en = 'ripe'
        color = '#FF5722'
        suggestion = '适合立即采摘，品质最佳'
        quality = '优良'
    else:
        stage = '完熟'
        stage_en = 'fully-ripe'
        color = '#F44336'
        suggestion = '需立即采摘，避免过熟掉落'
        quality = '特级'

    sugar = round(random.uniform(8, 22), 1)
    weight = round(random.uniform(100, 500), 1)
    diameter = round(random.uniform(5, 15), 1)
    color_score = round(random.uniform(0.4, 1.0), 2)
    size_score = round(random.uniform(0.4, 1.0), 2)

    return {
        'fruit_type': fruit_type,
        'fruit_name': fruit_names[fruit_type],
        'maturity_score': maturity_score,
        'maturity_percent': int(maturity_score * 100),
        'stage': stage,
        'stage_en': stage_en,
        'quality': quality,
        'color': color,
        'sugar_content': sugar,
        'estimated_weight': weight,
        'estimated_diameter': diameter,
        'color_score': color_score,
        'size_score': size_score,
        'suggestion': suggestion,
        'analyzed_at': datetime.now().isoformat()
    }


@app.route('/api/detect', methods=['POST'])
@login_required
def detect():
    if 'image' not in request.files:
        return jsonify({"error": "请上传图片"}), 400

    file = request.files['image']
    if file.filename == '':
        return jsonify({"error": "请选择图片"}), 400

    ext = file.filename.rsplit('.', 1)[-1].lower() if '.' in file.filename else 'jpg'
    if ext not in ['jpg', 'jpeg', 'png', 'bmp', 'webp']:
        return jsonify({"error": "不支持的图片格式"}), 400

    filename = f"{uuid.uuid4().hex}.{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    file.save(filepath)

    time.sleep(1.2)  # simulate analysis time

    result = analyze_maturity(filename)

    record = {
        "id": uuid.uuid4().hex[:12],
        "username": session['username'],
        "image": f"/static/uploads/{filename}",
        **result
    }

    records = load_records()
    records.insert(0, record)
    save_records(records)

    return jsonify({"success": True, "result": record})


@app.route('/api/records', methods=['GET'])
@login_required
def get_records():
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    fruit_type = request.args.get('fruit_type', '')
    stage = request.args.get('stage', '')

    records = load_records()
    user_records = [r for r in records if r['username'] == session['username']]

    if fruit_type:
        user_records = [r for r in user_records if r['fruit_type'] == fruit_type]
    if stage:
        user_records = [r for r in user_records if r['stage_en'] == stage]

    total = len(user_records)
    start = (page - 1) * per_page
    end = start + per_page
    page_records = user_records[start:end]

    return jsonify({
        "records": page_records,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": max(1, (total + per_page - 1) // per_page)
    })


@app.route('/api/stats', methods=['GET'])
@login_required
def get_stats():
    records = load_records()
    user_records = [r for r in records if r['username'] == session['username']]

    total = len(user_records)
    if total == 0:
        return jsonify({
            "total": 0, "avg_maturity": 0,
            "by_fruit": {}, "by_stage": {}, "by_quality": {},
            "recent": []
        })

    avg_maturity = round(sum(r['maturity_score'] for r in user_records) / total, 2)

    by_fruit = {}
    by_stage = {}
    by_quality = {}
    for r in user_records:
        fruit = r['fruit_name']
        by_fruit[fruit] = by_fruit.get(fruit, 0) + 1
        stage = r['stage']
        by_stage[stage] = by_stage.get(stage, 0) + 1
        quality = r['quality']
        by_quality[quality] = by_quality.get(quality, 0) + 1

    return jsonify({
        "total": total,
        "avg_maturity": avg_maturity,
        "avg_maturity_percent": int(avg_maturity * 100),
        "by_fruit": by_fruit,
        "by_stage": by_stage,
        "by_quality": by_quality,
        "recent": user_records[:6]
    })


@app.route('/api/video-detect', methods=['POST'])
@login_required
def video_detect():
    if 'video' not in request.files:
        return jsonify({"error": "请上传视频文件"}), 400

    file = request.files['video']
    if file.filename == '':
        return jsonify({"error": "请选择视频文件"}), 400

    ext = file.filename.rsplit('.', 1)[-1].lower() if '.' in file.filename else 'mp4'
    if ext not in ['mp4', 'avi', 'mov', 'mkv', 'webm', 'wmv', 'flv']:
        return jsonify({"error": "不支持的视频格式"}), 400

    filename = f"{uuid.uuid4().hex}.{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    file.save(filepath)

    import random
    random.seed(hash(filename) % (2**32))

    total_duration = round(random.uniform(8, 45), 1)
    frame_count = random.randint(5, 12)

    fruit_type = random.choice(['apple', 'orange', 'peach', 'pear', 'grape', 'jujube', 'persimmon', 'pomegranate'])
    fruit_names = {'apple': '苹果', 'orange': '橘子', 'peach': '桃子', 'pear': '梨',
                   'grape': '葡萄', 'jujube': '冬枣', 'persimmon': '柿子', 'pomegranate': '石榴'}

    base_maturity = random.uniform(0.3, 0.95)
    frames = []
    for i in range(frame_count):
        t = round(i * total_duration / frame_count, 1)
        noise = random.uniform(-0.08, 0.08)
        score = round(max(0.15, min(1.0, base_maturity + noise + random.uniform(-0.02, 0.02))), 2)

        if score < 0.5:
            stage = '未成熟'
            stage_en = 'unripe'
            color = '#4CAF50'
        elif score < 0.7:
            stage = '半成熟'
            stage_en = 'semi-ripe'
            color = '#FF9800'
        elif score < 0.9:
            stage = '成熟'
            stage_en = 'ripe'
            color = '#FF5722'
        else:
            stage = '完熟'
            stage_en = 'fully-ripe'
            color = '#F44336'

        frames.append({
            'frame': i + 1,
            'time': t,
            'maturity_score': score,
            'maturity_percent': int(score * 100),
            'stage': stage,
            'stage_en': stage_en,
            'color': color,
            'sugar_content': round(random.uniform(8, 22), 1),
            'estimated_weight': round(random.uniform(100, 500), 1),
            'estimated_diameter': round(random.uniform(5, 15), 1)
        })

    avg_maturity = round(sum(f['maturity_score'] for f in frames) / len(frames), 2)
    if avg_maturity < 0.5:
        overall_stage = '未成熟'
        overall_color = '#4CAF50'
        suggestion = '建议等待7-14天后再采摘'
    elif avg_maturity < 0.7:
        overall_stage = '半成熟'
        overall_color = '#FF9800'
        suggestion = '建议等待3-5天后再采摘'
    elif avg_maturity < 0.9:
        overall_stage = '成熟'
        overall_color = '#FF5722'
        suggestion = '适合立即采摘，品质最佳'
    else:
        overall_stage = '完熟'
        overall_color = '#F44336'
        suggestion = '需立即采摘，避免过熟掉落'

    quality_levels = ['一般', '良好', '优良', '特级']
    quality_idx = min(len(quality_levels) - 1, int(avg_maturity * len(quality_levels)))
    quality = quality_levels[quality_idx]

    video_id = uuid.uuid4().hex[:12]
    result = {
        'id': video_id,
        'filename': filename,
        'fruit_type': fruit_type,
        'fruit_name': fruit_names[fruit_type],
        'total_duration': total_duration,
        'frame_count': frame_count,
        'avg_maturity': avg_maturity,
        'avg_maturity_percent': int(avg_maturity * 100),
        'overall_stage': overall_stage,
        'overall_color': overall_color,
        'quality': quality,
        'suggestion': suggestion,
        'frames': frames,
        'analyzed_at': datetime.now().isoformat()
    }

    record = {
        "id": video_id,
        "username": session['username'],
        "type": "video",
        "video": f"/static/uploads/{filename}",
        **result
    }
    records = load_records()
    records.insert(0, record)
    save_records(records)

    return jsonify({"success": True, "result": result})


@app.route('/api/records/<record_id>', methods=['DELETE'])
@login_required
def delete_record(record_id):
    records = load_records()
    record = next((r for r in records if r['id'] == record_id and r['username'] == session['username']), None)
    if not record:
        return jsonify({"error": "记录不存在"}), 404

    image_path = record['image'].replace('/static/', 'static/', 1)
    full_path = os.path.join(os.path.dirname(__file__), image_path)
    if os.path.exists(full_path):
        os.remove(full_path)

    records = [r for r in records if not (r['id'] == record_id and r['username'] == session['username'])]
    save_records(records)
    return jsonify({"success": True})


if __name__ == '__main__':
    init_data()
    print("=" * 50)
    print("  果园成熟度检测系统  v1.0")
    print("  Orchard Maturity Detection System")
    print("=" * 50)
    print(f"  访问地址: http://127.0.0.1:5000")
    print(f"  默认账号: admin / admin123")
    print("=" * 50)
    app.run(debug=True, host='0.0.0.0', port=5000)
