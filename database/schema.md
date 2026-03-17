# Database Schema (Supabase / PostgreSQL)

## Table: schools
| Column | Type | Description |
|--------|------|-------------|
| id | BIGINT | Primary Key (Identity) |
| school_name | TEXT | Name of the school |
| province | TEXT | Province |
| type | TEXT | School type (Special, Center, Welfare) |
| latitude | DOUBLE PRECISION | Map latitude |
| longitude | DOUBLE PRECISION | Map longitude |
| phone | TEXT | Contact phone |
| email | TEXT | Contact email |
| logo_url | TEXT | School logo URL |
| created_at | TIMESTAMPTZ | Creation timestamp |

## Table: incidents
| Column | Type | Description |
|--------|------|-------------|
| id | BIGINT | Primary Key (Identity) |
| school_id | BIGINT | Foreign Key (schools.id) |
| category | TEXT | Incident category |
| subcategory | TEXT | Detailed category |
| description | TEXT | Description of event |
| incident_date | TEXT | Date of incident (ISO) |
| status | TEXT | pending, resolved, investigating |
| image_url | TEXT | URL to attached image |
| involved_person | TEXT | Person involved (Student, Teacher, etc.) |
| created_at | TIMESTAMPTZ | Creation timestamp |

## Table: users
| Column | Type | Description |
|--------|------|-------------|
| id | BIGINT | Primary Key (Identity) |
| name | TEXT | Full name |
| role | TEXT | Admin Central, Regional Office, School User |
| username | TEXT | Unique username |
| password_hash | TEXT | Hashed password |
| school_id | BIGINT | Associated school (for School User) |
| avatar_url | TEXT | Profile picture URL |
| created_at | TIMESTAMPTZ | Creation timestamp |

## Table: news
| Column | Type | Description |
|--------|------|-------------|
| id | BIGINT | Primary Key (Identity) |
| title | TEXT | News title |
| image | TEXT | Hero image URL |
| content | TEXT | News body content |
| date | TEXT | Publication date |
| gallery | JSONB | Array of gallery image URLs |
| views | BIGINT | Number of views |
| created_at | TIMESTAMPTZ | Creation timestamp |

## Table: documents
| Column | Type | Description |
|--------|------|-------------|
| id | BIGINT | Primary Key (Identity) |
| title | TEXT | Document title |
| file_url | TEXT | URL to file |
| image_url | TEXT | URL to document icon/image |
| date | TEXT | Upload date |
| created_at | TIMESTAMPTZ | Creation timestamp |

## Table: settings
| Column | Type | Description |
|--------|------|-------------|
| key | TEXT | Primary Key |
| value | TEXT | Setting value |
| updated_at | TIMESTAMPTZ | Last update timestamp |
