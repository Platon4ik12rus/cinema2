from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector
from datetime import date, datetime, timedelta, time
import random
import json

app = Flask(__name__)
CORS(app)

def get_db_connection():
    try:
        conn = mysql.connector.connect(
            host='localhost',
            user='root',
            password='',  # ← укажи пароль, если есть!
            database='cinema_db',
            charset='utf8mb4'
        )
        return conn
    except mysql.connector.Error as e:
        print(f"Ошибка подключения к БД: {e}")
        raise

def format_show_time(show_time):
    """Унифицированное форматирование времени в HH:MM"""
    if isinstance(show_time, datetime):
        return show_time.strftime('%H:%M')
    if isinstance(show_time, str):
        return show_time[:5]
    return str(show_time)[:5]

@app.route('/api/movies', methods=['GET'])
def get_movies():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    try:
        cursor.execute("""
            SELECT id, title, year, genre, rating, description, poster_url 
            FROM movies 
            ORDER BY id DESC
        """)
        movies = cursor.fetchall()
        
        base_date_str = request.args.get('date')
        if base_date_str:
            try:
                base_date = datetime.strptime(base_date_str, '%Y-%m-%d').date()
            except ValueError:
                base_date = date.today()
        else:
            base_date = date.today()
        
        for movie in movies:
            cursor.execute("""
                SELECT 
                    id AS session_id,
                    show_time,
                    hall_id AS hall,
                    format,
                    price
                FROM sessions 
                WHERE movie_id = %s 
                ORDER BY show_time
            """, (movie['id'],))
            
            template_sessions = cursor.fetchall()
            
            sessions = []
            for ts in template_sessions:
                raw_time = ts['show_time']
                if isinstance(raw_time, datetime):
                    time_obj = raw_time.time()
                elif isinstance(raw_time, str):
                    try:
                        time_obj = datetime.strptime(raw_time.split('.')[0], '%H:%M:%S').time()
                    except ValueError:
                        try:
                            time_obj = datetime.strptime(raw_time, '%H:%M').time()
                        except ValueError:
                            time_obj = time(14, 0)
                elif isinstance(raw_time, timedelta):
                    total_seconds = int(raw_time.total_seconds())
                    hours = total_seconds // 3600
                    minutes = (total_seconds % 3600) // 60
                    time_obj = time(hours % 24, minutes)
                else:
                    time_obj = time(14, 0)
                
                full_datetime = datetime.combine(base_date, time_obj)
                show_time_str = full_datetime.strftime('%H:%M')
                
                sessions.append({
                    'session_id': ts['session_id'],
                    'show_time': show_time_str,
                    'hall': ts['hall'],
                    'format': ts['format'],
                    'price': ts['price']
                })
            
            movie['sessions'] = sessions
        
        return jsonify(movies)
    
    except mysql.connector.Error as db_err:
        print(f"Ошибка БД в /api/movies: {db_err}")
        return jsonify({"error": f"Ошибка базы данных: {str(db_err)}"}), 500
    
    except Exception as e:
        print(f"Общая ошибка в /api/movies: {e}")
        return jsonify({"error": str(e)}), 500
    
    finally:
        cursor.close()
        conn.close()

@app.route('/api/session/<int:session_id>', methods=['GET'])
def get_session(session_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    try:
        cursor.execute("""
            SELECT 
                s.id,
                s.show_time,
                s.hall_id AS hall,
                s.format,
                s.price,
                IFNULL(s.occupied, '[]') AS occupied,
                m.title,
                m.poster_url
            FROM sessions s 
            JOIN movies m ON s.movie_id = m.id
            WHERE s.id = %s
        """, (session_id,))
        session = cursor.fetchone()
        
        if not session:
            return jsonify({'error': 'Сеанс не найден'}), 404
        
        session['show_time'] = format_show_time(session['show_time'])
        
        # Уникальные конфигурации залов — теперь передаются на фронт
        hall_configs = {
            1: {
                'name': 'Большой зал',
                'rows': 14,
                'seats_per_row': 20,
                'vip_rows': [1, 2, 3],
                'description': 'Классическая рассадка для блокбастеров'
            },
            2: {
                'name': 'Панорамный зал',
                'rows': 20,
                'seats_per_row': 10,
                'vip_rows': [],
                'description': 'Узкий, но очень длинный — иммерсивный эффект'
            },
            3: {
                'name': 'VIP-зал',
                'rows': 8,
                'seats_per_row': 12,
                'vip_rows': [2, 3, 4, 5, 6],
                'description': 'Широкие кресла, увеличенное расстояние'
            },
            4: {
                'name': 'Амфитеатр',
                'rows': 12,
                'seats_per_row': [10, 11, 12, 13, 14, 15, 16, 16, 15, 14, 13, 12],
                'vip_rows': [1, 2],
                'description': 'Задние ряды шире — лучший обзор'
            },
            5: {
                'name': 'Малый зал',
                'rows': 6,
                'seats_per_row': [8, 9, 10, 10, 9, 8],
                'vip_rows': [3],
                'description': 'Уютный зал для артхауса и ночных сеансов'
            }
        }
        
        config = hall_configs.get(session['hall'], {
            'name': 'Стандартный зал',
            'rows': 10,
            'seats_per_row': 15,
            'vip_rows': []
        })
        
        total_seats = sum(config['seats_per_row']) if isinstance(config['seats_per_row'], list) else config['rows'] * config['seats_per_row']
        occupied_count = int(total_seats * 0.2)
        occupied = random.sample(range(1, total_seats + 1), occupied_count)
        
        # Если occupied в БД — парсим JSON, иначе генерируем
        if session['occupied']:
            occupied = json.loads(session['occupied'])
        else:
            occupied = [{"row": random.randint(1, config['rows']), "seat": random.randint(1, config['seats_per_row'])} for _ in range(occupied_count)]
        
        session['config'] = config
        session['occupied'] = occupied
        
        return jsonify(session)
    
    except mysql.connector.Error as e:
        print(f"Ошибка БД в /api/session/{session_id}: {e}")
        return jsonify({"error": str(e)}), 500
    
    except Exception as e:
        print(f"Общая ошибка в /api/session/{session_id}: {e}")
        return jsonify({"error": str(e)}), 500
    
    finally:
        cursor.close()
        conn.close()

# Новый endpoint для создания заказа и сохранения в БД
@app.route('/api/order', methods=['POST'])
def create_order():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    data = request.get_json()
    session_id = data['sessionId']
    seats = data['seats']  # [{"row": int, "seat": int, "price": float}, ...]
    user_name = data['user']['name']
    user_email = data['user']['email']
    payment_method = data['paymentMethod']
    total_price = data['totalPrice']
    
    try:
        # Проверяем, что места свободны (по таблице tickets)
        for s in seats:
            if not isinstance(s['row'], int) or not isinstance(s['seat'], int):
                raise Exception(f"Неверные данные места: {s}")
            cursor.execute("""
                SELECT 1 FROM tickets 
                WHERE session_id = %s AND row = %s AND seat = %s
            """, (session_id, s['row'], s['seat']))
            if cursor.fetchone():
                raise Exception(f"Место Р{s['row']}-М{s['seat']} уже занято")

        # Создаём заказ
        cursor.execute("""
            INSERT INTO orders (session_id, user_name, user_email, total_price, payment_method)
            VALUES (%s, %s, %s, %s, %s)
        """, (session_id, user_name, user_email, total_price, payment_method))
        order_id = cursor.lastrowid

        # Создаём билеты
        for s in seats:
            cursor.execute("""
                INSERT INTO tickets (order_id, session_id, row, seat, price)
                VALUES (%s, %s, %s, %s, %s)
            """, (order_id, session_id, s['row'], s['seat'], s['price']))

        # Обновляем occupied в sessions (JSON-строка с массивом {"row":, "seat":})
        cursor.execute("SELECT occupied FROM sessions WHERE id = %s", (session_id,))
        current_occupied = cursor.fetchone()[0] or '[]'
        occupied_list = json.loads(current_occupied)
        new_occupied = occupied_list + [{"row": s['row'], "seat": s['seat']} for s in seats]
        cursor.execute("UPDATE sessions SET occupied = %s WHERE id = %s", (json.dumps(new_occupied), session_id))

        conn.commit()
        return jsonify({"success": True, "orderId": order_id}), 201
    
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 400
    
    finally:
        cursor.close()
        conn.close()

if __name__ == '__main__':
    app.run(debug=True, port=5000)