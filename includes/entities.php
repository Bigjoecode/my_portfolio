<?php
declare(strict_types=1);

/**
 * Content types managed by the generic admin CRUD (admin/manage.php).
 * Field types: text, textarea, rich, url, number, select, checkbox, image, date, tags
 */
function entities(): array
{
    $cats = project_categories();

    return [
        'projects' => [
            'label'   => 'Projects',
            'single'  => 'Project',
            'icon'    => '◆',
            'order'   => 'featured DESC, sort_order ASC, id DESC',
            'list'    => ['image', 'title', 'category', 'featured', 'published'],
            'fields'  => [
                'title'     => ['type' => 'text', 'label' => 'Title', 'required' => true],
                'slug'      => ['type' => 'text', 'label' => 'URL slug', 'help' => 'Leave empty to generate from the title.'],
                'category'  => ['type' => 'select', 'label' => 'Category', 'options' => $cats],
                'client'    => ['type' => 'text', 'label' => 'Client / Company'],
                'role'      => ['type' => 'text', 'label' => 'Your role', 'help' => 'e.g. Lead Automation Engineer'],
                'year'      => ['type' => 'text', 'label' => 'Year'],
                'summary'   => ['type' => 'textarea', 'label' => 'One-line summary', 'help' => 'Shown on cards. Lead with the outcome.'],
                'problem'   => ['type' => 'rich', 'label' => 'The challenge'],
                'solution'  => ['type' => 'rich', 'label' => 'What I built'],
                'results'   => ['type' => 'rich', 'label' => 'Results & impact'],
                'metrics'   => ['type' => 'textarea', 'label' => 'Key metrics', 'help' => 'One per line: <code>Label | Value</code> e.g. <code>Hours saved / month | 120+</code>'],
                'tech'      => ['type' => 'tags', 'label' => 'Tech / tools', 'help' => 'Comma separated: n8n, OpenAI, Next.js'],
                'image'     => ['type' => 'image', 'label' => 'Cover image'],
                'live_url'  => ['type' => 'url', 'label' => 'Live URL'],
                'repo_url'  => ['type' => 'url', 'label' => 'Source / repo URL'],
                'video_url' => ['type' => 'url', 'label' => 'Demo video URL (YouTube / Loom)'],
                'featured'  => ['type' => 'checkbox', 'label' => 'Featured (shown first, large card)'],
                'published' => ['type' => 'checkbox', 'label' => 'Published', 'default' => 1],
                'sort_order'=> ['type' => 'number', 'label' => 'Sort order', 'default' => 0],
            ],
        ],

        'experiences' => [
            'label'   => 'Experience & Milestones',
            'single'  => 'Entry',
            'icon'    => '◷',
            'order'   => 'sort_order ASC, id DESC',
            'list'    => ['kind', 'title', 'org', 'period'],
            'fields'  => [
                'kind'        => ['type' => 'select', 'label' => 'Type', 'options' => [
                    'work' => 'Work experience', 'milestone' => 'Milestone / achievement',
                    'certification' => 'Certification', 'education' => 'Education',
                ]],
                'title'       => ['type' => 'text', 'label' => 'Title / Role', 'required' => true],
                'org'         => ['type' => 'text', 'label' => 'Company / Organization'],
                'location'    => ['type' => 'text', 'label' => 'Location', 'help' => 'e.g. Remote'],
                'period'      => ['type' => 'text', 'label' => 'Period', 'help' => 'e.g. 2023 — Present'],
                'description' => ['type' => 'rich', 'label' => 'Description', 'help' => 'Use "- " lines for bullet points. Quantify impact.'],
                'tags'        => ['type' => 'tags', 'label' => 'Tags / tools'],
                'link'        => ['type' => 'url', 'label' => 'Link (credential, company, etc.)'],
                'sort_order'  => ['type' => 'number', 'label' => 'Sort order', 'default' => 0, 'help' => 'Lower numbers appear first.'],
            ],
        ],

        'services' => [
            'label'   => 'Expertise Areas',
            'single'  => 'Expertise area',
            'icon'    => '✦',
            'order'   => 'sort_order ASC, id ASC',
            'list'    => ['title', 'tools'],
            'fields'  => [
                'title'       => ['type' => 'text', 'label' => 'Title', 'required' => true],
                'tagline'     => ['type' => 'text', 'label' => 'Tagline'],
                'description' => ['type' => 'textarea', 'label' => 'Description'],
                'tools'       => ['type' => 'tags', 'label' => 'Tools'],
                'icon'        => ['type' => 'select', 'label' => 'Icon', 'options' => [
                    'bolt' => 'Bolt (automation)', 'brain' => 'Brain (AI)', 'code' => 'Code (web)',
                    'chart' => 'Chart (SEO)', 'phone' => 'Phone (mobile)', 'cube' => 'Cube (software)',
                    'flow' => 'Flow (workflows)', 'spark' => 'Spark',
                ]],
                'sort_order'  => ['type' => 'number', 'label' => 'Sort order', 'default' => 0],
            ],
        ],

        'skills' => [
            'label'   => 'Skills',
            'single'  => 'Skill',
            'icon'    => '▲',
            'order'   => 'category ASC, sort_order ASC, level DESC',
            'list'    => ['name', 'category', 'level'],
            'fields'  => [
                'name'       => ['type' => 'text', 'label' => 'Skill', 'required' => true],
                'category'   => ['type' => 'text', 'label' => 'Group', 'help' => 'e.g. AI & Automation, Frontend, Backend, Mobile, SEO, DevOps'],
                'level'      => ['type' => 'number', 'label' => 'Proficiency (0-100)', 'default' => 80],
                'sort_order' => ['type' => 'number', 'label' => 'Sort order', 'default' => 0],
            ],
        ],

        'testimonials' => [
            'label'   => 'Testimonials',
            'single'  => 'Testimonial',
            'icon'    => '❝',
            'order'   => 'sort_order ASC, id DESC',
            'list'    => ['avatar', 'name', 'company'],
            'fields'  => [
                'name'       => ['type' => 'text', 'label' => 'Name', 'required' => true],
                'role'       => ['type' => 'text', 'label' => 'Role'],
                'company'    => ['type' => 'text', 'label' => 'Company'],
                'quote'      => ['type' => 'textarea', 'label' => 'Quote', 'required' => true],
                'avatar'     => ['type' => 'image', 'label' => 'Photo'],
                'link'       => ['type' => 'url', 'label' => 'Link (LinkedIn recommendation, etc.)'],
                'sort_order' => ['type' => 'number', 'label' => 'Sort order', 'default' => 0],
            ],
        ],
    ];
}
