export const globalStyles = {
    body: {
        margin: 0,
        padding: 0,
        fontFamily: 'var(--font-geist-sans), sans-serif',
        backgroundColor: '#f8f9fa',
        color: '#212529',
        lineHeight: 1.5,
    },
    a: {
        globalLinkStyle: "flex items-center lg:space-x-3 space-x-1 lg:px-3 px-1 lg:py-3 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
    },
    'a:hover': {
        textDecoration: 'underline',
    },
    h1: {
        fontSize: '2rem',
        marginBottom: '1rem',
    },
    h2: {
        fontSize: '1.75rem',
        marginBottom: '0.75rem',
    },
    h3: {
        fontSize: '1.5rem',
        marginBottom: '0.5rem',
    },
    p: {
        marginBottom: '1rem',
    },
    border: {
        thin: `border-[1px] border-gray-300`,
        hover: `border-2 hover:border-gray-300`
    }
}