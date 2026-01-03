from app.pymongo_database import get_database

db = get_database()
users_collection = db['users']

# Update all users to mark as verified for testing
result = users_collection.update_many(
    {},
    {'$set': {'is_verified': True}}
)

print(f'Verified {result.modified_count} user(s)')

# List all users with their verification tokens
users = users_collection.find({}, {
    'email': 1, 
    'is_verified': 1, 
    'role': 1, 
    'verification_token': 1,
    'personal_details.first_name': 1,
    'personal_details.last_name': 1
})
print('\nAll users:')
for user in users:
    name = f"{user.get('personal_details', {}).get('first_name', '')} {user.get('personal_details', {}).get('last_name', '')}"
    print(f"\n  Email: {user['email']}")
    print(f"  Name: {name}")
    print(f"  Role: {user['role']}")
    print(f"  Verified: {user.get('is_verified', False)}")
    if user.get('verification_token'):
        print(f"  Verification Link: http://localhost:3000/verify-email?token={user['verification_token']}")

